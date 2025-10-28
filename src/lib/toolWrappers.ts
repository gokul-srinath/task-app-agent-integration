// src/lib/toolWrappers.ts
import axios from 'axios';
import { ToolFn, ToolResult } from './toolTypes';
import { createAuditLog } from '../service/audit.service';

// import { taskService } from '../services/taskService'; // if you prefer direct service calls

const INTERNAL_API_BASE = process.env.INTERNAL_API_URL || 'http://localhost:3000';

/**
 * Example wrapper that calls internal REST endpoint.
 * If executor runs inside same process as Task service, call taskService.* directly (recommended).
 * Each wrapper returns a ToolResult { success, data, error } and also writes an audit log.
 */

export const createTask: ToolFn = async (params, meta = {}) => {
  try {
    // Prefer direct service call if available (faster, no network hop)
    // const created = await taskService.create(params);
    const resp = await axios.post(`${INTERNAL_API_BASE}/tasks`, params, { timeout: 10_000 });
    const result = resp.data;
    await createAuditLog(meta.userId ?? null, 'tool_call', { action: 'createTask', params, result });
    return { success: true, data: result };
  } catch (err: any) {
    const message = err?.response?.data || err?.message || String(err);
    await createAuditLog(meta.userId ?? null, 'tool_error', { action: 'createTask', params, error: message });
    return { success: false, error: message };
  }
};

export const updateTask: ToolFn = async (params, meta = {}) => {
  try {
    // const updated = await taskService.update(params.taskId, params);
    const { taskId, ...rest } = params;
    const resp = await axios.patch(`${INTERNAL_API_BASE}/tasks/${taskId}`, rest, { timeout: 10_000 });
    const result = resp.data;
    await createAuditLog(meta.userId ?? null, 'tool_call', { action: 'updateTask', params, result });
    return { success: true, data: result };
  } catch (err: any) {
    const message = err?.response?.data || err?.message || String(err);
    await createAuditLog(meta.userId ?? null, 'tool_error', { action: 'updateTask', params, error: message });
    return { success: false, error: message };
  }
};

export const assignTask: ToolFn = async (params, meta = {}) => {
  try {
    // Example internal endpoint: POST /tasks/:id/assign
    const resp = await axios.post(`${INTERNAL_API_BASE}/tasks/${params.taskId}/assign`, { assigneeId: params.assigneeId }, { timeout: 10_000 });
    const result = resp.data;
    await createAuditLog(meta.userId ?? null, 'tool_call', { action: 'assignTask', params, result });
    return { success: true, data: result };
  } catch (err: any) {
    const message = err?.response?.data || err?.message || String(err);
    await createAuditLog(meta.userId ?? null, 'tool_error', { action: 'assignTask', params, error: message });
    return { success: false, error: message };
  }
};

/**
 * Export map of wrappers so registry can import them collectively.
 */
export default {
  createTask,
  updateTask,
  assignTask
};
