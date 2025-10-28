// src/services/messageService.ts

import { Op } from 'sequelize';
import Message, { MessageRole } from '../models/Messages';

export type SimpleMessage = { role: MessageRole; content: string; tokens?: number };

/**
 * persistMessage
 * Saves a message record and returns the created row.
 */
export const persistMessage = async (
  userId: number,
  role: MessageRole,
  content: string,
  tokensEstimate?: number
) => {
  try {
    const rec = await Message.create({
      user_id: userId,
      role,
      content,
      tokens_estimate: tokensEstimate ?? estimateTokens(content)
    });
    return rec;
  } catch (err) {
    console.error('persistMessage error', err);
    throw err;
  }
};

/**
 * fetchLastNMessages
 * Returns messages for a user in chronological order (old -> new).
 */
export const fetchLastNMessages = async (userId: number, n = 20): Promise<SimpleMessage[]> => {
  const rows = await Message.findAll({
    where: { user_id: userId },
    order: [['created_at', 'DESC']],
    limit: n
  });
  return rows.reverse().map(r => ({ role: r.role as MessageRole, content: r.content, tokens: r.tokens_estimate ?? estimateTokens(r.content) }));
};

/**
 * estimateTokens
 * Simple heuristic estimator: words / 0.75 (adjust to taste).
 * Use a tokenizer for accurate counts if desired.
 */
export const estimateTokens = (text: string): number => {
  if (!text) return 0;
  const words = text.trim().split(/\s+/).length;
  // heuristic: ~0.75 words per token (approx)
  return Math.max(1, Math.round(words / 0.75));
};

/**
 * fetchMessagesWithinTokenBudget
 * Returns most recent messages trimmed (old->new) such that total tokens <= maxTokens.
 * Implementation: fetch a window of recent messages (default 200) and keep newest-first until budget reached.
 */
export const fetchMessagesWithinTokenBudget = async (userId: number, maxTokens = 1200, fetchWindow = 200): Promise<SimpleMessage[]> => {
  const rows = await Message.findAll({
    where: { user_id: userId },
    order: [['created_at', 'DESC']],
    limit: fetchWindow
  });

  const msgs = rows.map(r => ({ role: r.role as MessageRole, content: r.content, tokens: r.tokens_estimate ?? estimateTokens(r.content) }));
  let total = 0;
  const kept: SimpleMessage[] = [];

  for (const m of msgs) {
    if (total + (m.tokens ?? 0) > maxTokens) break;
    kept.push(m);
    total += m.tokens ?? 0;
  }

  return kept.reverse(); // return chronological order old -> new
};

/**
 * pruneOldMessages
 * Deletes messages older than olderThanDays. Returns number of deleted rows.
 */
export const pruneOldMessages = async (olderThanDays = 90) => {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 3600 * 1000);
  const deleted = await Message.destroy({
    where: { created_at: { [Op.lt]: cutoff } }
  });
  return deleted;
};

/**
 * fetchMessagesSince
 * Helper: get messages after a given date (useful for incremental sync)
 */
export const fetchMessagesSince = async (userId: number, since: Date, limit = 100): Promise<SimpleMessage[]> => {
  const rows = await Message.findAll({
    where: { user_id: userId, created_at: { [Op.gte]: since } },
    order: [['created_at', 'ASC']],
    limit
  });
  return rows.map(r => ({ role: r.role as MessageRole, content: r.content, tokens: r.tokens_estimate ?? estimateTokens(r.content) }));
};
