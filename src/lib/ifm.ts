import { createOpenAI } from '@ai-sdk/openai';

const apiKey = process.env.IFM_API_KEY || '';
const baseURL = process.env.IFM_BASE_URL || 'https://api.ifm.ai/v1';

// Global reasoning cache preserving traces across multi-turn and multi-step conversations
const reasoningCache = new Map<string, string>();

/**
 * Custom fetch interceptor for IFM API.
 * Enforces the multi-turn contract where every assistant message in the conversation history
 * must include a supported thinking field (reasoning_content, reasoning, think, think_fast, or think_faster).
 */
const ifmFetch: typeof fetch = async (input, init) => {
  let modifiedInit = init;
  const urlStr = input.toString();

  if (urlStr.includes('/chat/completions') && init?.body) {
    try {
      const body = JSON.parse(init.body.toString());
      if (Array.isArray(body.messages)) {
        let modified = false;

        body.messages = body.messages.map((msg: Record<string, unknown>) => {
          if (msg.role === 'assistant') {
            const hasThinkingField =
              msg.reasoning_content !== undefined ||
              msg.reasoning !== undefined ||
              msg.think !== undefined ||
              msg.think_fast !== undefined ||
              msg.think_faster !== undefined;

            if (!hasThinkingField) {
              let cachedReasoning = '';

              if (Array.isArray(msg.tool_calls)) {
                for (const tc of msg.tool_calls as Array<{ id?: string }>) {
                  if (tc?.id && reasoningCache.has(tc.id)) {
                    cachedReasoning = reasoningCache.get(tc.id) || '';
                    break;
                  }
                }
              }

              if (!cachedReasoning && typeof msg.content === 'string') {
                cachedReasoning = reasoningCache.get(msg.content) || '';
              }

              modified = true;
              return {
                ...msg,
                reasoning: cachedReasoning,
                reasoning_content: cachedReasoning,
              };
            }
          }
          return msg;
        });

        if (modified) {
          modifiedInit = {
            ...init,
            body: JSON.stringify(body),
          };
        }
      }
    } catch (e) {
      console.error('Failed to parse or modify IFM request body:', e);
    }
  }

  const res = await fetch(input, modifiedInit);

  // Cache any reasoning traces returned by the model for subsequent turns
  if (res.ok && urlStr.includes('/chat/completions')) {
    try {
      const clone = res.clone();
      const data = await clone.json();
      const msg = data.choices?.[0]?.message;
      if (msg) {
        const reasoning = msg.reasoning_content || msg.reasoning || '';
        if (reasoning) {
          if (typeof msg.content === 'string' && msg.content) {
            reasoningCache.set(msg.content, reasoning);
          }
          if (Array.isArray(msg.tool_calls)) {
            for (const tc of msg.tool_calls as Array<{ id?: string }>) {
              if (tc?.id) reasoningCache.set(tc.id, reasoning);
            }
          }
        }
      }
    } catch {
      // Ignore response caching failures
    }
  }

  return res;
};

export const ifm = createOpenAI({
  baseURL,
  apiKey,
  fetch: ifmFetch,
});

export const K2_CHAT_MODEL = process.env.IFM_CHAT_MODEL || 'IFM/K2-Horizon-375B-A23B';
export const JAIS_ASR_MODEL = process.env.IFM_TRANSCRIPTION_MODEL || 'IFM/Jais-ASR';
