// src/lib/executor.ts
import { createAuditLog } from '../service/audit.service';
import { runTool, getRegisteredToolNames } from './toolRegistry';
import { PlanStep } from './toolTypes';


export const executePlan = async (userId: number, plan: { steps: PlanStep[] }) => {
  const results: Record<string, any> = {};

  // Optional safety checks
  const allowed = getRegisteredToolNames();
  for (const step of plan.steps) {
    if (!allowed.includes(step.action)) {
      await createAuditLog(userId, 'executor_reject', { reason: 'action_not_allowed', step });
      return { success: false, error: `Action ${step.action} is not allowed` };
    }
  }

  // Execute sequentially - can be extended to DAG resolution
  for (const step of plan.steps) {
    // dependency check
    if (step.dependsOn) {
      for (const dep of step.dependsOn) {
        if (!results[dep] || results[dep].status !== 'success') {
          await createAuditLog(userId, 'executor_error', { stepId: step.id, error: `Dependency ${dep} failed` });
          return { success: false, error: `Dependency ${dep} not satisfied` };
        }
      }
    }

    // Run tool via registry (validates params)
    const meta = { userId, idempotencyKey: `${planIdFromContextOrCaller()}_${step.id}` }; // implement planId...
    const toolResp:any = await runTool(step.action, step.params, meta);

    // persist result and audit
    if (toolResp.success) {
      results[step.id] = { status: 'success', result: toolResp.data };
      await createAuditLog(userId, 'tool_call', { stepId: step.id, action: step.action, params: step.params, result: toolResp.data });
    } else {
      results[step.id] = { status: 'error', error: toolResp.error, details: toolResp['details'] ?? null };
      await createAuditLog(userId, 'tool_error', { stepId: step.id, action: step.action, params: step.params, error: toolResp.error, details: toolResp['details'] ?? null });
      // stop on first error — alternative: continue with best-effort
      return { success: false, results };
    }
  }

  return { success: true, results };
};

// stub — caller should provide a planId; here for completeness
const planIdFromContextOrCaller = () => {
  return 'localPlan'; // replace with real plan id from controller
};
