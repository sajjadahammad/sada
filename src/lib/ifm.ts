import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

export const IFM_API_KEY = process.env.IFM_API_KEY || '';
export const IFM_BASE_URL = process.env.IFM_BASE_URL || 'https://api.ifm.ai/v1';
export const K2_CHAT_MODEL = process.env.IFM_CHAT_MODEL || 'IFM/K2-Horizon-375B-A23B';
export const JAIS_ASR_MODEL = process.env.IFM_TRANSCRIPTION_MODEL || 'IFM/Jais-ASR';

type Body = Record<string, unknown>;

/**
 * IFM expects every assistant turn to carry its reasoning trace (docs.ifm.ai/docs/multi-turn);
 * an empty string is valid. The provider already sends `reasoning_content` for turns that have a
 * reasoning part, so this fills the gap for turns that have none (e.g. plain history).
 * Low effort reduces new reasoning tokens; existing traces must still be replayed verbatim.
 */
export function withReasoningField(body: Body): Body {
  if (!Array.isArray(body.messages)) return body;
  return {
    ...body,
    chat_template_kwargs: {
      ...(body.chat_template_kwargs as Record<string, unknown> | undefined),
      reasoning_effort: 'low',
    },
    messages: body.messages.map((m: Body) =>
      m.role === 'assistant' && m.reasoning_content === undefined && m.reasoning === undefined
        ? { ...m, reasoning_content: '' }
        : m
    ),
  };
}

/**
 * Per-request IFM provider on the standard OpenAI-compatible package. `sessionId` sets X-Session-ID so a
 * conversation stays on the node holding its KV-cache prefix (docs.ifm.ai/docs/session-routing).
 */
export function createIfm({ sessionId }: { sessionId?: string } = {}) {
  const provider = createOpenAICompatible({
    name: 'ifm',
    baseURL: IFM_BASE_URL,
    apiKey: IFM_API_KEY,
    headers: sessionId ? { 'X-Session-ID': sessionId } : undefined,
    includeUsage: true,
    transformRequestBody: withReasoningField,
  });

  return { model: (id: string) => provider.chatModel(id) };
}
