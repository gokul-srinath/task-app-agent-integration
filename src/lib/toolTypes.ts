// src/lib/toolTypes.ts
export type ToolResult = {
  success: boolean;
  data?: any;
  error?: string;
};

export type ToolFn = (params: any, meta?: { userId?: number; idempotencyKey?: string }) => Promise<ToolResult>;

export type PlanStep = {
  id: string;
  action: string;
  params: Record<string, any>;
  dependsOn?: string[];
  metadata?: Record<string, any>;
};
