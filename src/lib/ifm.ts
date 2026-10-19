import { createOpenAI } from '@ai-sdk/openai';

export const IFM_API_KEY = process.env.IFM_API_KEY || '';
export const IFM_BASE_URL = process.env.IFM_BASE_URL || 'https://api.ifm.ai/v1';
export const K2_CHAT_MODEL = process.env.IFM_CHAT_MODEL || 'IFM/K2-Horizon-375B-A23B';
export const JAIS_ASR_MODEL = process.env.IFM_TRANSCRIPTION_MODEL || 'IFM/Jais-ASR';

type Msg = Record<string, unknown>;

const THINKING_FIELDS = ['reasoning_content', 'reasoning', 'think', 'think_fast', 'think_faster'];

/**
 * Per-request IFM provider (no shared state between users).
 *
 * IFM requires every assistant turn to be replayed with its reasoning trace verbatim
 * (docs.ifm.ai/docs/multi-turn). The AI SDK drops that field, so this fetch wrapper:
 *  - records `reasoning_content` from each response (tee'd, so streaming is never blocked),
 *    keyed by tool-call id, to re-attach on the next step of the tool loop;
 *  - fills plain assistant history turns from `historyReasoning` (in order), else "" (a valid value);
 *  - sends `X-Session-ID` so a conversation stays on the node holding its KV-cache prefix.
 */
export function createIfm({
  sessionId,
  historyReasoning = [],
}: { sessionId?: string; historyReasoning?: string[] } = {}) {
  const byToolCall = new Map<string, string>();
  let lastReasoning = '';
  let pending: Promise<void> = Promise.resolve();

  const commit = (reasoning: string, toolCallIds: string[]) => {
    lastReasoning = reasoning;
    for (const id of toolCallIds) byToolCall.set(id, reasoning);
  };

  async function recordStream(body: ReadableStream<Uint8Array>) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let reasoning = '';
    const ids: string[] = [];

    const onLine = (line: string) => {
      if (!line.startsWith('data:')) return;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') return;
      try {
        const delta = JSON.parse(data).choices?.[0]?.delta;
        if (!delta) return;
        reasoning += delta.reasoning_content ?? delta.reasoning ?? '';
        for (const tc of delta.tool_calls ?? []) if (tc?.id) ids.push(tc.id);
      } catch {
        // partial or non-JSON line
      }
    };

    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        lines.forEach(onLine);
      }
      onLine(buffer);
    } catch {
      // aborted stream: keep whatever was captured
    }
    commit(reasoning, ids);
  }

  function patchBody(raw: string): string {
    try {
      const body = JSON.parse(raw);
      if (!Array.isArray(body.messages)) return raw;
      let history = 0;
      body.messages = body.messages.map((msg: Msg) => {
        if (msg.role !== 'assistant') return msg;
        const toolCalls = Array.isArray(msg.tool_calls) ? (msg.tool_calls as Array<{ id?: string }>) : [];
        let reasoning: string | undefined;
        if (toolCalls.length > 0) {
          reasoning = toolCalls.map((tc) => (tc.id ? byToolCall.get(tc.id) : undefined)).find(Boolean);
        } else {
          reasoning = historyReasoning[history++];
        }
        if (THINKING_FIELDS.some((f) => msg[f] !== undefined)) return msg;
        return { ...msg, reasoning_content: reasoning ?? '', reasoning: reasoning ?? '' };
      });
      return JSON.stringify(body);
    } catch {
      return raw;
    }
  }

  const ifmFetch: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.includes('/chat/completions')) return fetch(input, init);

    await pending; // the previous step's trace must be recorded before the next request is built
    const next: RequestInit = { ...init };
    if (typeof init?.body === 'string') next.body = patchBody(init.body);
    if (sessionId) {
      const headers = new Headers(init?.headers);
      headers.set('X-Session-ID', sessionId);
      next.headers = headers;
    }

    const res = await fetch(input, next);
    if (!res.ok || !res.body) return res;

    if (res.headers.get('content-type')?.includes('text/event-stream')) {
      const [forSdk, forUs] = res.body.tee();
      pending = recordStream(forUs);
      return new Response(forSdk, { status: res.status, statusText: res.statusText, headers: res.headers });
    }

    try {
      const msg = (await res.clone().json()).choices?.[0]?.message;
      const ids = Array.isArray(msg?.tool_calls) ? msg.tool_calls.map((t: { id?: string }) => t.id).filter(Boolean) : [];
      commit(msg?.reasoning_content ?? msg?.reasoning ?? '', ids);
    } catch {
      // not JSON
    }
    return res;
  };

  const provider = createOpenAI({ baseURL: IFM_BASE_URL, apiKey: IFM_API_KEY, fetch: ifmFetch });

  return {
    model: (id: string) => provider.chat(id),
    /** Reasoning of the most recent assistant turn (call after the stream has finished). */
    finalReasoning: async () => {
      await pending;
      return lastReasoning;
    },
  };
}
