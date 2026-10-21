import type { ModelMessage } from 'ai';

export const CHAT_INPUT_LIMITS = { maxMessages: 30, maxContent: 8000, maxReasoning: 200_000 };

/**
 * Turn untrusted client history into model messages. Only well-formed user/assistant turns survive (a client
 * can't inject "system" turns), sizes are capped, and assistant reasoning is replayed verbatim as IFM requires.
 * Returns null unless the history starts and ends with a user turn.
 */
export function sanitizeMessages(raw: unknown): ModelMessage[] | null {
  if (!Array.isArray(raw)) return null;

  const out: ModelMessage[] = [];
  for (const m of raw.slice(-CHAT_INPUT_LIMITS.maxMessages)) {
    if ((m?.role !== 'user' && m?.role !== 'assistant') || typeof m.content !== 'string' || !m.content.trim()) continue;
    const text = m.content.slice(0, CHAT_INPUT_LIMITS.maxContent);

    if (m.role === 'user') {
      out.push({ role: 'user', content: text });
      continue;
    }
    const trace = m.reasoning_content ?? m.reasoning;
    // Reject oversized traces rather than silently changing IFM's required replay.
    if (typeof trace === 'string' && trace.length > CHAT_INPUT_LIMITS.maxReasoning) return null;
    out.push(typeof trace === 'string' && trace.length > 0
      ? { role: 'assistant', content: [{ type: 'reasoning', text: trace }, { type: 'text', text }] }
      : { role: 'assistant', content: text });
  }

  while (out.length > 0 && out[0].role !== 'user') out.shift();
  if (out.length === 0 || out[out.length - 1].role !== 'user') return null;
  return out;
}
