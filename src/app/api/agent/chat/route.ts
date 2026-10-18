import { NextRequest, NextResponse } from 'next/server';
import { generateText } from 'ai';
import { ifm, K2_CHAT_MODEL } from '@/lib/ifm';
import { createWorkspaceTools } from '@/lib/tools';
import { store } from '@/lib/store';
import { PendingApproval, ToolExecutionRecord } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { messages, selectedNoteId } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages array is required' }, { status: 400 });
    }

    const createdApprovals: PendingApproval[] = [];
    const recordedToolCalls: ToolExecutionRecord[] = [];

    const tools = createWorkspaceTools((approval) => {
      createdApprovals.push(approval);
    });

    let contextPrompt = '';
    if (selectedNoteId) {
      const selectedNote = store.getNote(selectedNoteId);
      if (selectedNote) {
        contextPrompt = `\n\n[CURRENTLY OPEN NOTE IN UI]:
ID: ${selectedNote.id}
Title: ${selectedNote.title}
Language: ${selectedNote.detected_language}
Full Text: ${selectedNote.text}`;
      }
    }

    const systemPrompt = `You are Sada Agent, an intelligent AI assistant built to turn Arabic and English voice notes into organized, actionable work.
You have access to the user's workspace notes and internal tasks through registered tools.

CORE RULES:
1. Always ground your answers in actual notes or tasks. Always cite note IDs (e.g. [note_ar_01] or [note_en_02]) and task IDs when referring to content.
2. If the user asks about client requirements, deadlines, or topics, use the 'search_notes' and 'get_note' tools to retrieve verified information.
3. If the user asks to create tasks or extract action items, first inspect existing tasks with 'list_tasks' to avoid duplicates, then call 'create_tasks'.
4. Do not invent assignees, deadlines, or facts that are not present in the transcripts. If a deadline is not specified, state that it is unspecified.
5. Support both Arabic and English naturally. If the user speaks or queries in Arabic, answer in fluent Arabic. If in English, answer in English.
6. When you call an action tool like 'create_tasks' or 'update_task', it will generate an approval proposal card for the user. Explain clearly what you have proposed so the user can review and approve it.
${contextPrompt}`;

    const formattedMessages = messages.map(
      (m: { role: string; content?: string; reasoning?: string; reasoning_content?: string; thinking?: string }) => {
        const item: {
          role: 'user' | 'assistant' | 'system';
          content: string;
          reasoning_content?: string;
          reasoning?: string;
        } = {
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content || '',
        };

        if (m.role === 'assistant') {
          const thinking = m.reasoning_content ?? m.reasoning ?? m.thinking ?? '';
          item.reasoning_content = thinking;
          item.reasoning = thinking;
        }

        return item;
      }
    );

    const result = await generateText({
      model: ifm.chat(K2_CHAT_MODEL),
      system: systemPrompt,
      messages: formattedMessages,
      tools,
      maxSteps: 6,
    });

    // Extract tool calls from steps
    for (const step of result.steps) {
      if (step.toolCalls && step.toolCalls.length > 0) {
        for (const tc of step.toolCalls) {
          const matchingResult = step.toolResults?.find(tr => tr.toolCallId === tc.toolCallId);
          recordedToolCalls.push({
            id: tc.toolCallId,
            toolName: tc.toolName,
            args: (tc.args as Record<string, unknown>) || {},
            result: matchingResult ? matchingResult.result : undefined,
            status: matchingResult ? 'completed' : 'executing'
          });
        }
      }
    }

    // Extract citations
    const citedNoteIds = new Set<string>();
    const noteMatches = result.text.match(/note_[a-z0-9_]+/gi) || [];
    for (const id of noteMatches) {
      citedNoteIds.add(id);
    }
    for (const tc of recordedToolCalls) {
      if (tc.args && typeof tc.args === 'object') {
        const anyArgs = tc.args as Record<string, unknown>;
        if (anyArgs.noteId) citedNoteIds.add(String(anyArgs.noteId));
        if (anyArgs.source_note_id) citedNoteIds.add(String(anyArgs.source_note_id));
      }
    }

    const citations = Array.from(citedNoteIds).map(id => {
      const note = store.getNote(id);
      return note ? { noteId: note.id, title: note.title } : null;
    }).filter(Boolean);

    return NextResponse.json({
      text: result.text,
      toolCalls: recordedToolCalls,
      approvals: createdApprovals,
      citations,
      finishReason: result.finishReason,
      stepCount: result.steps.length,
    });
  } catch (err: unknown) {
    console.error('Agent chat error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
