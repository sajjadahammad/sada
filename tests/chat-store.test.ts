import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createUIMessageStreamResponse, type InferUIMessageChunk } from 'ai';
import { emptyChat, forgetChat, getChat, resolveApproval, runChat, stopChat, useChatStore } from '@/features/chat/chat-store';
import { toChatMessage, toUIMessage, type AgentUIMessage } from '@/features/chat/chat-message';

vi.mock('swr', () => ({ mutate: vi.fn() }));

const options = { text: 'Summarize my notes', model: 'test-model', modelLabel: 'Test' };
const fetchMock = vi.fn();

beforeEach(() => {
  for (const key of Object.keys(useChatStore.getState().chats)) forgetChat(key);
  useChatStore.setState({ chats: {}, draftKey: 'draft_test' });
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe('chat store regressions', () => {
  it('can stop while the conversation is still being created', async () => {
    fetchMock.mockImplementation((_url, init) => new Promise((_resolve, reject) => {
      if (init.signal.aborted) return reject(init.signal.reason);
      init.signal.addEventListener('abort', () => reject(init.signal.reason));
    }));
    const run = runChat(options);
    stopChat('draft_test');
    await run;
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(useChatStore.getState().chats.draft_test.running).toBe(false);
    expect(getChat('draft_test').messages[0].role).toBe('user');
  });

  it('does not resurrect a deleted conversation after aborting its stream', async () => {
    useChatStore.getState().patch('convo_test', { ...emptyChat, loaded: true });
    fetchMock.mockImplementation((_url, init) => new Promise((_resolve, reject) => {
      if (init.signal.aborted) return reject(init.signal.reason);
      init.signal.addEventListener('abort', () => reject(init.signal.reason));
    }));
    const run = runChat({ ...options, conversationId: 'convo_test' });
    forgetChat('convo_test');
    await run;
    expect(useChatStore.getState().chats.convo_test).toBeUndefined();
  });

  it('keeps an approval decision made before the stream finishes', async () => {
    let stream!: ReadableStreamDefaultController<InferUIMessageChunk<AgentUIMessage>>;
    fetchMock.mockResolvedValueOnce(createUIMessageStreamResponse({ stream: new ReadableStream({ start(controller) { stream = controller; } }) }));
    fetchMock.mockResolvedValueOnce(Response.json({ success: true }));
    const run = runChat({ ...options, conversationId: 'convo_test' });
    stream.enqueue({ type: 'start' });
    stream.enqueue({ type: 'data-approval', id: 'approval_test', data: {
      id: 'approval_test', decision: 'pending', proposed: [{ title: 'Call client', due: '', src: '' }],
    } });
    await vi.waitFor(() => expect(toChatMessage(getChat('convo_test').messages.at(-1)!).approval?.id).toBe('approval_test'));
    await resolveApproval('approved', 'approval_test');
    stream.enqueue({ type: 'finish', messageMetadata: { saved: true } });
    stream.close();
    await run;
    expect(toChatMessage(getChat('convo_test').messages.at(-1)!, useChatStore.getState().chats.convo_test.decisions).approval?.decision).toBe('approved');
  });

  it('moves the Stop controller to the newly created conversation', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ conversation: { id: 'convo_new' } }));
    fetchMock.mockImplementationOnce((_url, init) => new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(init.signal.reason));
    }));
    const run = runChat(options);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    stopChat('convo_new');
    await run;
    expect(useChatStore.getState().chats.convo_new.running).toBe(false);
    expect(useChatStore.getState().chats.draft_test).toBeUndefined();
  });

  it('replays saved history and reasoning through the SDK transport', async () => {
    const sdk = getChat('convo_history');
    sdk.messages = [
      toUIMessage({ id: 'u1', role: 'user', content: 'First question' }),
      toUIMessage({ id: 'a1', role: 'assistant', content: 'First answer', reasoning: 'original trace' }),
    ];
    fetchMock.mockResolvedValueOnce(createUIMessageStreamResponse({ stream: new ReadableStream({ start(stream) {
      stream.enqueue({ type: 'start' });
      stream.enqueue({ type: 'text-start', id: 'answer' });
      stream.enqueue({ type: 'text-delta', id: 'answer', delta: 'Next answer' });
      stream.enqueue({ type: 'text-end', id: 'answer' });
      stream.enqueue({ type: 'finish', messageMetadata: { saved: true, reasoning: 'next trace' } });
      stream.close();
    } }) }));
    await runChat({ ...options, conversationId: 'convo_history', selectedNoteId: 'note_1' });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({ conversationId: 'convo_history', selectedNoteId: 'note_1', model: options.model });
    expect(body.messages).toEqual([
      { role: 'user', content: 'First question' },
      { role: 'assistant', content: 'First answer', reasoning_content: 'original trace' },
      { role: 'user', content: options.text },
    ]);
    expect(toChatMessage(sdk.messages.at(-1)!)).toMatchObject({ content: 'Next answer', reasoning: 'next trace' });
  });

  it('keeps background chat instances and streams independent', async () => {
    const streams: ReadableStreamDefaultController<InferUIMessageChunk<AgentUIMessage>>[] = [];
    fetchMock.mockImplementation(() => Promise.resolve(createUIMessageStreamResponse({ stream: new ReadableStream({ start(stream) { streams.push(stream); } }) })));
    const first = runChat({ ...options, conversationId: 'convo_first' });
    const second = runChat({ ...options, conversationId: 'convo_second' });
    await vi.waitFor(() => expect(streams).toHaveLength(2));
    expect(getChat('convo_first')).not.toBe(getChat('convo_second'));
    for (const [i, stream] of streams.entries()) {
      stream.enqueue({ type: 'start' });
      stream.enqueue({ type: 'text-start', id: 'answer' });
      stream.enqueue({ type: 'text-delta', id: 'answer', delta: `Answer ${i}` });
      stream.enqueue({ type: 'text-end', id: 'answer' });
      stream.enqueue({ type: 'finish', messageMetadata: { saved: true } });
      stream.close();
    }
    await Promise.all([first, second]);
    expect(toChatMessage(getChat('convo_first').messages.at(-1)!).content).toBe('Answer 0');
    expect(toChatMessage(getChat('convo_second').messages.at(-1)!).content).toBe('Answer 1');
  });
});
