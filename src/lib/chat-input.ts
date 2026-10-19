import type { ModelMessage } from 'ai';

export const CHAT_INPUT_LIMITS = { maxMessages: 30, maxContent: 8000, maxReasoning: 20000 };

/**
 * Turn untrusted client history into model messages. Only well-formed user/assistant turns survive (a client
 * can't inject "system" turns), sizes are capped, and an assistant turn's stored reasoning trace is replayed
 * as a standard reasoning part (IFM wants it back verbatim). Returns null unless the history starts with a
 * user turn and ends with one.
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
    out.push(
      typeof trace === 'string' && trace.trim()
        ? {
            role: 'assistant',
            content: [
              { type: 'reasoning', text: trace.slice(0, CHAT_INPUT_LIMITS.maxReasoning) },
              { type: 'text', text },
            ],
          }
        : { role: 'assistant', content: text }
    );
  }

  while (out.length > 0 && out[0].role !== 'user') out.shift();
  if (out.length === 0 || out[out.length - 1].role !== 'user') return null;
  return out;
}
