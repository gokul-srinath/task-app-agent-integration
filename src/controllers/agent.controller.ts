// src/controllers/agentController.ts
import { Request, Response } from 'express';
import { persistMessage, fetchMessagesWithinTokenBudget } from '../service/message.service'
import { callPlanner } from '../lib/llm';
import { validatePlan } from '../lib/planValidator';

import { executePlan } from '../lib/executor';
import { getRegisteredToolNames } from '../lib/toolRegistry';
import { createAuditLog } from '../service/audit.service';

const DEFAULT_MAX_CONTEXT_TOKENS = Number(process.env.AGENT_MAX_CONTEXT_TOKENS ?? 1200);
const PLANNER_TIMEOUT_MS = Number(process.env.PLANNER_TIMEOUT_MS ?? 20_000);
const AUTO_EXECUTE_ENV = process.env.AUTO_EXECUTE ?? 'false'; // default false
const AUTO_EXECUTE = AUTO_EXECUTE_ENV.toLowerCase() === 'true';

/**
 * Helper: build a deterministic system instruction for planner.
 * Keep it explicit: required JSON schema and allowed actions.
 */
const buildSystemInstruction = (allowedActions: string[]) => {
  return [
    'You are a planner. Given the user instruction and the conversation context, produce a JSON object that strictly follows this schema:',
    '{ "steps": [ { "id": string, "action": string, "params": object, "dependsOn?": [string], "metadata?": object } ], "metadata?": object }',
    `Allowed actions: ${allowedActions.join(', ')}.`,
    'Return strictly VALID JSON only. Do NOT include any explanatory text, no code fences, no YAML, no extra text before or after the JSON. If unable to produce a valid plan, return an empty plan: {"steps": []}.'
  ].join('\n');
};

/**
 * Extract JSON substring heuristically if model returned extra text.
 * Finds first '{' or '[' and attempts to parse progressively until success.
 */
const tryExtractJson = (raw: string): string | null => {
  const s = raw.trim();
  if (!s) return null;
  // Quick path: if starts with JSON root
  if (s.startsWith('{') || s.startsWith('[')) {
    try { JSON.parse(s); return s; } catch (_) { /* fallthrough */ }
  }
  // find first brace or bracket
  const firstBrace = s.indexOf('{');
  const firstBracket = s.indexOf('[');
  const startCandidates = [firstBrace, firstBracket].filter(i => i >= 0);
  if (startCandidates.length === 0) return null;
  const start = Math.min(...startCandidates);
  // attempt progressive parse by finding matching closing braces/brackets
  const substr = s.slice(start);
  // naive attempt: find last occurrence of '}' or ']'
  const lastBrace = substr.lastIndexOf('}');
  const lastBracket = substr.lastIndexOf(']');
  const endCandidates = [lastBrace, lastBracket].filter(i => i >= 0);
  if (endCandidates.length === 0) return null;
  const end = Math.max(...endCandidates);
  const candidate = substr.slice(0, end + 1);
  try { JSON.parse(candidate); return candidate; } catch (_e) { return null; }
};

export const runAgent = async (req: Request, res: Response) => {
  try {
    // 1) Auth: get user id from req.user (adjust to your auth)
    const userId = Number((req as any).user?.id ?? req.body.userId ?? null);
    if (!userId) {
      return res.status(401).json({ error: 'unauthenticated' });
    }

    // 2) Body
    const { instruction, execute = false, maxContextTokens = DEFAULT_MAX_CONTEXT_TOKENS, taskSummary } = req.body ?? {};
    if (!instruction || typeof instruction !== 'string') {
      return res.status(400).json({ error: 'instruction (string) required' });
    }

    // 3) Persist user message
    await persistMessage(userId, 'user', instruction);

    // 4) Fetch recent messages under token budget
    const messages = await fetchMessagesWithinTokenBudget(userId, Number(maxContextTokens));

    // 5) Build prompt
    const allowedActions = getRegisteredToolNames();
    const systemInstruction = buildSystemInstruction(allowedActions);

    // Compose prompt: system, instruction, optional summary, messages
    const parts: string[] = [];
    parts.push(`SYSTEM:\n${systemInstruction}\n\n`);
    parts.push(`USER_INSTRUCTION:\n${instruction}\n\n`);
    if (taskSummary) parts.push(`TASK_SUMMARY:\n${taskSummary}\n\n`);
    if (messages && messages.length) {
      parts.push('CONTEXT_MESSAGES:\n[');
      for (const m of messages) {
        // escape newlines to keep JSON-safe textual content
        const safeContent = (m.content || '').replace(/\r/g, '\\r').replace(/\n/g, '\\n');
        parts.push(`{"role":"${m.role}","content":"${safeContent}"},`);
      }
      parts.push(']\n\n');
    }
    parts.push('Return JSON only.');
    const prompt = parts.join('\n');

    // 6) Call planner (LLM)
    let plannerRaw: string;
    try {
      // callPlanner should internalize timeout/retry; here pass prompt and timeout
      plannerRaw = await callPlanner(prompt, PLANNER_TIMEOUT_MS);
    } catch (err: any) {
      const errMsg = err?.message ?? String(err);
      await createAuditLog(userId, 'planner_error', { error: errMsg, instruction });
      return res.status(502).json({ error: 'planner_call_failed', detail: errMsg });
    }

    // 7) Audit raw planner output
    await createAuditLog(userId, 'planner_raw', { raw: plannerRaw, instruction });

    // 8) Try direct JSON parse, or extract JSON substring heuristically
    let planObj: any = null;
    try {
      // first try raw
      planObj = JSON.parse(plannerRaw);
    } catch (_) {
      // try extract substring
      const extracted = tryExtractJson(plannerRaw);
      if (extracted) {
        try {
          planObj = JSON.parse(extracted);
        } catch (e) {
          // fallthrough to error
        }
      }
    }

    if (!planObj) {
      await createAuditLog(userId, 'planner_parse_error', { raw: plannerRaw });
      return res.status(500).json({ error: 'planner_returned_invalid_json', raw: plannerRaw });
    }

    // 9) Validate plan with zod + allowedActions
    const validation = validatePlan(planObj, allowedActions, 100); // allow up to 100 steps if desired
    if (!validation.success) {
      await createAuditLog(userId, 'plan_invalid', { errors: validation.errors, raw: plannerRaw });
      return res.status(400).json({ error: 'plan_validation_failed', details: validation.errors });
    }

    // 10) Audit preview
    await createAuditLog(userId, 'plan_preview', { plan: validation.value });

    // 11) If execute requested (and allowed), run the executor
    const shouldExecute = Boolean(execute) || AUTO_EXECUTE;
    if (shouldExecute) {
      // Create a record that execution was requested
      await createAuditLog(userId, 'execution_request', { plan: validation.value, requestedBy: userId });

      // Execute (executor should handle idempotency & errors)
      const execResult = await executePlan(userId, validation.value);
      await createAuditLog(userId, 'execution_result', { execResult });

      return res.json({ plan: validation.value, execResult });
    }

    // 12) Return plan preview only
    return res.json({ plan: validation.value });
  } catch (err: any) {
    console.error('agent.run error', err);
    return res.status(500).json({ error: 'internal_error', detail: err?.message ?? String(err) });
  }
};
