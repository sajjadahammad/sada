import type { UIMessage } from 'ai';
import type { AgentStepProps } from './AgentStep';
import type { LiveApproval } from '@/lib/chat-shapes';

type Citation = { noteId: string; title: string };
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  meta?: string;
  steps?: AgentStepProps[];
  citations?: Citation[];
  reasoning?: string;
  model?: string;
  approval?: LiveApproval;
}
export type AgentUIMessage = UIMessage<
  Omit<ChatMessage, 'id' | 'role' | 'content'> & { saved?: boolean },
  { step: AgentStepProps; citations: Citation[]; approval: LiveApproval }
>;
export function toUIMessage({ id, role, content, ...metadata }: ChatMessage): AgentUIMessage {
  return { id, role, metadata, parts: [{ type: 'text', text: content }] };
}
export function toChatMessage(message: AgentUIMessage, decisions: Record<string, 'approved' | 'rejected'> = {}): ChatMessage {
  const result: ChatMessage = {
    ...message.metadata, id: message.id, role: message.role === 'user' ? 'user' : 'assistant',
    content: message.parts.filter((p) => p.type === 'text').map((p) => p.text).join(''),
  };
  const steps = message.parts.filter((p) => p.type === 'data-step').map((p) => p.data);
  if (steps.length) result.steps = steps;
  for (const part of message.parts) {
    if (part.type === 'data-citations') result.citations = part.data;
    if (part.type === 'data-approval') result.approval = part.data;
  }
  if (result.approval && decisions[result.approval.id]) result.approval = { ...result.approval, decision: decisions[result.approval.id] };
  return result;
}
