// src/services/auditService.ts
import AuditLog from '../models/AuditLog';

export type AuditPayload = any;

/**
 * createAuditLog
 * - userId: number | null
 * - type: small string categorizing event, eg 'planner_raw','plan_preview','tool_call','tool_error','execution_result'
 * - payload: arbitrary JSON (plan, error, result, raw model output)
 */
export const createAuditLog = async (userId: number | null, type: string, payload?: AuditPayload) => {
  try {
    const rec = await AuditLog.create({
      user_id: userId ?? null,
      type,
      payload: payload ?? null
    });
    return rec;
  } catch (err) {
    // fail safe: don't throw in hot paths — log and return null
    console.error('createAuditLog failed', err);
    return null;
  }
};

/**
 * fetchAuditLogs
 * - options: { userId?, type?, limit?, afterDate?, beforeDate?, order }
 */
export const fetchAuditLogs = async (options: {
  userId?: number;
  type?: string;
  limit?: number;
  afterDate?: Date;
  beforeDate?: Date;
  order?: 'ASC' | 'DESC';
} = {}) => {
  const { userId, type, limit = 50, afterDate, beforeDate, order = 'DESC' } = options;
  const where: any = {};

  if (userId !== undefined) where.user_id = userId;
  if (type) where.type = type;
  if (afterDate) where.created_at = { ...where.created_at, $gte: afterDate };
  if (beforeDate) where.created_at = { ...where.created_at, $lte: beforeDate };

  // Note: Sequelize v6 uses Op; adjust if you prefer Op.gte/lte
  const results = await AuditLog.findAll({
    where,
    limit,
    order: [['created_at', order]]
  });
  return results;
};

/**
 * pruneAuditLogs
 * - deletes logs older than `olderThanDays`
 * - returns number of deleted rows
 */
export const pruneAuditLogs = async (olderThanDays = 90) => {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 3600 * 1000);
  const res = await AuditLog.destroy({
    where: {
      created_at: { $lt: cutoff } // adjust to Sequelize.Op.lt if needed
    }
  });
  return res;
};
