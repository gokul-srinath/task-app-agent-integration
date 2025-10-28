// src/lib/toolRegistry.ts
import { ToolFn } from './toolTypes';
import toolWrappers from './toolWrappers';
import { ToolParamsSchemaMap } from './toolSchemas';
import { z } from 'zod';

/**
 * Tool Registry
 *
 * - Keeps the canonical mapping of actionName -> ToolFn
 * - Validates params using Zod before calling the tool
 * - Acts as the single place to whitelist allowed actions
 * - Returns a safe-to-consume ToolResult
 */

type RegistryEntry = {
  fn: ToolFn;
  paramSchema?: z.ZodTypeAny;
  description?: string;
};

const registry: Record<string, RegistryEntry> = {
  createTask: { fn: toolWrappers.createTask, paramSchema: ToolParamsSchemaMap.createTask, description: 'Create a task' },
  updateTask: { fn: toolWrappers.updateTask, paramSchema: ToolParamsSchemaMap.updateTask, description: 'Update a task' },
  assignTask: { fn: toolWrappers.assignTask, paramSchema: ToolParamsSchemaMap.assignTask, description: 'Assign a task to user' }
};

/**
 * Execute a registered tool with validation and standardized error handling.
 */
export const runTool = async (actionName: string, params: any, meta?: { userId?: number; idempotencyKey?: string }) => {
  const entry = registry[actionName];
  if (!entry) {
    return { success: false, error: `Unknown tool: ${actionName}` } as const;
  }

  // Validate params if schema exists
  if (entry.paramSchema) {
    const parseResult = entry.paramSchema.safeParse(params);
    if (!parseResult.success) {
      const formatted = parseResult.error.format();
      return { success: false, error: `Invalid params for ${actionName}`, details: formatted } as const;
    }
    params = parseResult.data; // use the parsed/coerced data
  }

  try {
    const result = await entry.fn(params, meta);
    return result;
  } catch (err: any) {
    return { success: false, error: err?.message ?? String(err) } as const;
  }
};

export const getRegisteredToolNames = (): string[] => Object.keys(registry);

export const getToolSchema = (actionName: string) => registry[actionName]?.paramSchema ?? null;

export default registry;
