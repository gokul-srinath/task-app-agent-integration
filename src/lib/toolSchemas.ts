// src/lib/toolSchemas.ts
import { z } from 'zod';

/**
 * Validate params per action.
 * Extend/adjust schemas to match your real API contract.
 */

export const CreateTaskParamsSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  dueDate: z.string().optional(), // ISO date
  assigneeId: z.number().optional(),
  metadata: z.record(z.string(),z.any()).optional()
});

export const UpdateTaskParamsSchema = z.object({
  taskId: z.number(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  dueDate: z.string().optional(),
  metadata: z.record(z.string(),z.any()).optional()
});

export const AssignTaskParamsSchema = z.object({
  taskId: z.number(),
  assigneeId: z.number()
});

export const ToolParamsSchemaMap: Record<string, z.ZodTypeAny> = {
  createTask: CreateTaskParamsSchema,
  updateTask: UpdateTaskParamsSchema,
  assignTask: AssignTaskParamsSchema
};
