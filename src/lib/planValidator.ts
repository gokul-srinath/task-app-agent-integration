// src/lib/planValidator.ts
import { z } from "zod";
import { PlanStep } from "./toolTypes";

const StepSchema = z.object({
  id: z.string().min(1),
  action: z.string().min(1),
  params: z.record(z.string(), z.any()),
  dependsOn: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const PlanSchema = z.object({
  steps: z.array(StepSchema).min(1),
  metadata: z.record(z.string(), z.any()).optional(),
});

export type Plan = z.infer<typeof PlanSchema>;
export type ValidationResult =
  | { success: true; value: Plan }
  | { success: false; errors: string[] };

/**
 * validatePlan
 * - maybePlan: unknown input
 * - allowedActions: optional whitelist (defaults to no whitelist)
 * - maxSteps: safety cap
 */
export const validatePlan = (
  maybePlan: unknown,
  allowedActions: string[] = [],
  maxSteps = 50
): ValidationResult => {
  const result: any = PlanSchema.safeParse(maybePlan);
  if (!result.success) {
    // flatten zod errors to strings
    const zodErrors = result.error.errors.map((e: any) => {
      const path = e.path && e.path.length ? `${e.path.join(".")}: ` : "";
      return `${path}${e.message}`;
    });
    return { success: false, errors: zodErrors };
  }

  const parsed = result.data;
  const ids = new Set(parsed.steps.map((s: PlanStep) => s.id));
  if (ids.size !== parsed.steps.length) {
    return { success: false, errors: ["Step ids must be unique"] };
  }

  // check allowed actions if provided
  if (allowedActions.length) {
    const bad = parsed.steps
      .filter((s: PlanStep) => !allowedActions.includes(s.action))
      .map((s: any) => s.action);
    if (bad.length) {
      return {
        success: false,
        errors: [
          `Disallowed actions found: ${Array.from(new Set(bad)).join(", ")}`,
        ],
      };
    }
  }

  for (const step of parsed.steps) {
    if (step.dependsOn) {
      for (const dep of step.dependsOn) {
        if (!ids.has(dep)) {
          return {
            success: false,
            errors: [`Step ${step.id} depends on unknown step ${dep}`],
          };
        }
      }
    }
  }

  if (parsed.steps.length > maxSteps) {
    return {
      success: false,
      errors: [
        `Plan has too many steps (${parsed.steps.length}), max ${maxSteps}`,
      ],
    };
  }

  return { success: true, value: parsed };
};
