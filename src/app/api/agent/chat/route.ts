import { NextRequest, NextResponse } from 'next/server';
import { streamText, generateText } from 'ai';
import { ifm, K2_CHAT_MODEL } from '@/lib/ifm';
import { createWorkspaceTools } from '@/lib/tools';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { store } from '@/lib/store';
import { PendingApproval, ToolExecutionRecord } from '@/lib/types';
import { getAdaptedMcpTools } from '@/lib/mcp/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getToolLabels(toolName: string, args: Record<string, unknown>, result?: unknown): { label: string; doneLabel: string; detail: string } {
  switch (toolName) {
    case 'search_notes': {
      const q = (args?.query as string) || '';
      const count = (result as { count?: number })?.count ?? 0;
      return {
        label: q ? `Searching notes for "${q}"` : 'Searching notes',
        doneLabel: 'Searched notes',
        detail: count === 1 ? '1 note found' : `${count} notes found`,
      };
    }
    case 'list_tasks': {
      const count = (result as { count?: number })?.count ?? 0;
      return {
        label: 'Checking existing tasks',
        doneLabel: 'Checked existing tasks',
        detail: count === 0 ? 'No existing tasks found' : `${count} existing task(s) checked`,
      };
    }
    case 'get_note': {
      const noteId = (args?.noteId as string) || '';
      return {
        label: `Reading note transcript (${noteId})`,
        doneLabel: 'Read note transcript',
        detail: 'Loaded full transcript',
      };
    }
    case 'create_tasks': {
      const tasks = (args?.tasks as Array<{ title?: string }>) || [];
      return {
        label: 'Preparing tasks',
        doneLabel: 'Prepared tasks',
        detail: `${tasks.length} new task(s), waiting for your approval`,
      };
    }
    case 'update_task': {
      return {
        label: 'Preparing task update',
        doneLabel: 'Prepared task update',
        detail: 'Waiting for your approval',
      };
    }
    case 'save_summary': {
      return {
        label: 'Generating summary',
        doneLabel: 'Generated summary',
        detail: 'Saved to note metadata',
      };
    }
    default:
      return {
        label: `Running ${toolName}`,
        doneLabel: `Completed ${toolName}`,
        detail: 'Done',
      };
  }
}

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const { messages, selectedNoteId, stream = true, model: requestedModel } = json;
    const requested = typeof requestedModel === 'string' ? requestedModel.trim() : '';
    // api.ifm.ai hosted endpoint currently serves K2 Horizon 375B & Jais-3 MoVA 36B
    const activeModel =
      requested === 'IFM/Jais-3-MoVA-36B-A4B'
        ? 'IFM/Jais-3-MoVA-36B-A4B'
        : K2_CHAT_MODEL;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages array is required' }, { status: 400 });
    }

    const createdApprovals: PendingApproval[] = [];
    const recordedToolCalls: ToolExecutionRecord[] = [];

    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id || null;

    const workspaceTools = createWorkspaceTools((approval) => {
      createdApprovals.push(approval);
    }, userId);

    let mcpTools = {};
    try {
      mcpTools = await getAdaptedMcpTools();
    } catch (mcpErr) {
      console.warn('Could not load external MCP tools:', mcpErr);
    }

    const tools = { ...workspaceTools, ...mcpTools };

    let contextPrompt = '';
    if (selectedNoteId) {
      let selectedNote: { id: string; title: string; detected_language?: string; text?: string } | null = null;
      try {
        const supabase = createAdminClient();
        let q = supabase.from('notes').select('*').eq('id', selectedNoteId);
        if (userId) q = q.eq('user_id', userId);
        const { data } = await q.single();
        if (data) selectedNote = data;
      } catch {
        // fallback
      }

      if (!selectedNote) {
        selectedNote = store.getNote(selectedNoteId) || null;
      }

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
1. WORKSPACE SCOPE: Questions about clients, demands, projects, deliverables, deadlines, notes, or tasks are ALWAYS valid workspace queries. ALWAYS call 'search_notes' first to inspect what voice notes the user has recorded.
2. NO REPEATED LOOPS: If 'search_notes' returns no exact match for a keyword, do NOT repeatedly call 'search_notes' with synonyms. Instead, check the 'available_notes' list returned by the tool, explain clearly what voice notes exist in their workspace, and offer to help with those.
3. GROUNDING & CITATIONS: Always ground your answers in actual notes or tasks. Always cite note IDs and task IDs when referring to content.
4. TASK EXTRACTION: If the user asks to create tasks or extract action items, first inspect existing tasks with 'list_tasks' to avoid duplicates, then call 'create_tasks'.
5. ACCURACY: Do not invent assignees, deadlines, or facts that are not present in the transcripts. If a deadline is not specified, state that it is unspecified.
6. BILINGUAL FLUENCY: Support both Arabic and English naturally. If the user speaks or queries in Arabic, answer in fluent Arabic. If in English, answer in English.
7. NON-WORKSPACE TRIVIA ONLY: ONLY decline queries that are clear external trivia, general chat, or coding (e.g. "what is the capital of india", "tell me a joke", "write python code"). Politely refuse in 1 sentence:
   - English: "I am Sada, your workspace assistant. I can only assist you with searching, organizing, and managing tasks from your voice notes."
   - Arabic: "أنا صدى، مساعدك لملاحظاتك الصوتية ومهامك. يمكنني فقط مساعدتك في البحث في ملاحظاتك وتنظيم المهام المستخرجة منها."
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

    // If client requested non-streaming JSON:
    if (!stream) {
      const result = await generateText({
        model: ifm.chat(activeModel),
        system: systemPrompt,
        messages: formattedMessages,
        tools,
        maxSteps: 6,
      });

      for (const step of result.steps) {
        if (step.toolCalls && step.toolCalls.length > 0) {
          for (const tc of step.toolCalls) {
            const matchingResult = step.toolResults?.find((tr) => tr.toolCallId === tc.toolCallId);
            recordedToolCalls.push({
              id: tc.toolCallId,
              toolName: tc.toolName,
              args: (tc.args as Record<string, unknown>) || {},
              result: matchingResult ? matchingResult.result : undefined,
              status: matchingResult ? 'completed' : 'executing',
            });
          }
        }
      }

      const citedNoteIds = new Set<string>();
      const noteMatches = result.text.match(/note_[a-z0-9_]+/gi) || [];
      for (const id of noteMatches) citedNoteIds.add(id);
      for (const tc of recordedToolCalls) {
        if (tc.args && typeof tc.args === 'object') {
          const anyArgs = tc.args as Record<string, unknown>;
          if (anyArgs.noteId) citedNoteIds.add(String(anyArgs.noteId));
          if (anyArgs.source_note_id) citedNoteIds.add(String(anyArgs.source_note_id));
        }
      }

      const citations = Array.from(citedNoteIds)
        .map((id) => {
          const note = store.getNote(id);
          return note ? { noteId: note.id, title: note.title } : null;
        })
        .filter(Boolean);

      return NextResponse.json({
        text: result.text,
        toolCalls: recordedToolCalls,
        approvals: createdApprovals,
        citations,
        finishReason: result.finishReason,
        stepCount: result.steps.length,
      });
    }

    // Default: Streaming Server-Sent Events (SSE) Response
    const textEncoder = new TextEncoder();

    const responseStream = new ReadableStream({
      async start(controller) {
        function emit(data: Record<string, unknown>) {
          controller.enqueue(textEncoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        }

        try {
          const result = streamText({
            model: ifm.chat(activeModel),
            system: systemPrompt,
            messages: formattedMessages,
            tools,
            maxSteps: 6,
          });

          // Stream real-time events (tool calls, tool results, and text tokens)
          for await (const part of result.fullStream) {
            if (part.type === 'tool-call') {
              const labels = getToolLabels(
                part.toolName,
                (part.args as Record<string, unknown>) || {}
              );
              emit({
                type: 'step',
                id: part.toolCallId,
                toolName: part.toolName,
                label: labels.label,
                detail: 'Analyzing…',
                running: true,
                done: false,
              });
            } else if (part.type === 'tool-result') {
              const labels = getToolLabels(
                part.toolName,
                (part.args as Record<string, unknown>) || {},
                part.result
              );
              emit({
                type: 'step',
                id: part.toolCallId,
                toolName: part.toolName,
                label: labels.doneLabel,
                detail: labels.detail,
                running: false,
                done: true,
                result: part.result,
              });
            } else if (part.type === 'text-delta') {
              emit({
                type: 'text-delta',
                delta: part.textDelta,
                text: part.textDelta,
              });
            }
          }

          // Await final result for tools, citations, approvals
          const fullText = await result.text;
          const steps = await result.steps;

          for (const step of steps) {
            if (step.toolCalls && step.toolCalls.length > 0) {
              for (const tc of step.toolCalls) {
                const matchingResult = step.toolResults?.find((tr) => tr.toolCallId === tc.toolCallId);
                recordedToolCalls.push({
                  id: tc.toolCallId,
                  toolName: tc.toolName,
                  args: (tc.args as Record<string, unknown>) || {},
                  result: matchingResult ? matchingResult.result : undefined,
                  status: matchingResult ? 'completed' : 'executing',
                });
              }
            }
          }

          // Extract citations
          const citedNoteIds = new Set<string>();
          const noteMatches = fullText.match(/note_[a-z0-9_]+/gi) || [];
          for (const id of noteMatches) citedNoteIds.add(id);
          for (const tc of recordedToolCalls) {
            if (tc.args && typeof tc.args === 'object') {
              const anyArgs = tc.args as Record<string, unknown>;
              if (anyArgs.noteId) citedNoteIds.add(String(anyArgs.noteId));
              if (anyArgs.source_note_id) citedNoteIds.add(String(anyArgs.source_note_id));
            }
          }

          const citations = Array.from(citedNoteIds)
            .map((id) => {
              const note = store.getNote(id);
              return note ? { noteId: note.id, title: note.title } : null;
            })
            .filter(Boolean);

          emit({
            type: 'finish',
            fullText,
            approvals: createdApprovals,
            citations,
            finishReason: await result.finishReason,
          });

          controller.close();
        } catch (streamErr: unknown) {
          console.error('Stream processing error:', streamErr);
          const errorMsg = streamErr instanceof Error ? streamErr.message : 'Streaming error';
          emit({ type: 'error', error: errorMsg });
          controller.close();
        }
      },
    });

    return new Response(responseStream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (err: unknown) {
    console.error('Agent chat error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
