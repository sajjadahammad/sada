import { createOpenAI } from '@ai-sdk/openai';
import { generateText, tool, isStepCount } from 'ai';
import { z } from 'zod';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.IFM_API_KEY;

const ifm = createOpenAI({
  baseURL: 'https://api.ifm.ai/v1',
  apiKey: apiKey,
  compatibility: 'compatible',
});

const mockNotes = [
  {
    id: 'note_001',
    title: 'Client Briefing - FinTech Dashboard',
    detected_language: 'ar',
    created_at: '2026-10-15',
    text: 'العميل يطلب إضافة لوحة تحكم باللغة العربية مع دعم الرسوم البيانية الفورية، والموعد النهائي للتسليم هو يوم الخميس القادم. ويجب إرسال نموذج أولي غداً للمراجعة.',
    segments: [
      { start: 0.0, end: 4.2, text: 'العميل يطلب إضافة لوحة تحكم باللغة العربية' },
      { start: 4.5, end: 8.8, text: 'مع دعم الرسوم البيانية الفورية، والموعد النهائي للتسليم هو يوم الخميس القادم' },
      { start: 9.0, end: 12.3, text: 'ويجب إرسال نموذج أولي غداً للمراجعة' }
    ]
  },
  {
    id: 'note_002',
    title: 'Marketing Landing Page Feedback',
    detected_language: 'en',
    created_at: '2026-10-16',
    text: 'Client requested modern hero section with dark mode, 3 testimonial cards, and a direct CTA for voice recording. Also fix mobile padding on navigation bar.',
    segments: [
      { start: 0.0, end: 5.1, text: 'Client requested modern hero section with dark mode and 3 testimonial cards' },
      { start: 5.3, end: 9.7, text: 'and a direct CTA for voice recording. Also fix mobile padding on navigation bar.' }
    ]
  }
];

const mockTasks = [
  {
    id: 'task_001',
    title: 'Fix mobile padding on navigation bar',
    status: 'pending',
    due_date: '2026-10-18',
    source_note_id: 'note_002'
  }
];

async function runTest() {
  console.log('Testing Vercel AI SDK with K2 Horizon on IFM (multi-step tool agent)...');

  const model = ifm.chat('IFM/K2-Horizon-375B-A23B');

  try {
    const result = await generateText({
      model,
      system: `You are Sada Agent, an intelligent assistant for managing Arabic and English voice notes and tasks.
When answering questions about notes or tasks, always cite the exact note ID (e.g. [note_001]) and verify evidence using the provided tools.
Never invent tasks or deadlines. Answer concisely and clearly.`,
      prompt: 'Check my notes about the FinTech dashboard and tell me what the client requested and when the deliverables are due. If there are new action items, specify them.',
      tools: {
        search_notes: tool({
          description: 'Search through user voice notes by keyword or topic',
          parameters: z.object({
            query: z.string().describe('Search query for notes')
          }),
          execute: async ({ query }) => {
            console.log(`\n>>> [TOOL EXECUTED] search_notes(query: "${query}")`);
            const q = query.toLowerCase();
            const results = mockNotes.filter(n =>
              n.title.toLowerCase().includes(q) ||
              n.text.toLowerCase().includes(q) ||
              query.includes('fintech') || query.includes('dashboard') || query.includes('لوحة')
            ).map(n => ({
              id: n.id,
              title: n.title,
              language: n.detected_language,
              snippet: n.text.slice(0, 100) + '...'
            }));
            return { results };
          }
        }),
        get_note: tool({
          description: 'Fetch the full transcript and segments of a note by ID',
          parameters: z.object({
            noteId: z.string().describe('The ID of the note')
          }),
          execute: async ({ noteId }) => {
            console.log(`\n>>> [TOOL EXECUTED] get_note(noteId: "${noteId}")`);
            const found = mockNotes.find(n => n.id === noteId);
            if (!found) return { error: 'Note not found' };
            return found;
          }
        }),
        list_tasks: tool({
          description: 'List current tasks in workspace to avoid duplicates',
          parameters: z.object({}),
          execute: async () => {
            console.log(`\n>>> [TOOL EXECUTED] list_tasks()`);
            return { tasks: mockTasks };
          }
        })
      },
      stopWhen: isStepCount(5),
    });

    console.log('\n====================================');
    console.log('--- VERCEL AI SDK AGENT COMPLETED ---');
    console.log('====================================');
    console.log('\nFinal Answer:\n', result.text);
    console.log('\nTotal Steps Executed:', result.steps.length);
    for (const [i, step] of result.steps.entries()) {
      console.log(`\n--- Step ${i + 1} ---`);
      console.log('Finish Reason:', step.finishReason);
      if (step.toolCalls && step.toolCalls.length > 0) {
        console.log('Tool Calls:', step.toolCalls.map(tc => `${tc.toolName}(${JSON.stringify(tc.input)})`));
      }
      if (step.toolResults && step.toolResults.length > 0) {
        console.log('Tool Results count:', step.toolResults.length);
      }
      if (step.text) {
        console.log('Text produced in this step:', step.text);
      }
    }
  } catch (err) {
    console.error('Error during Vercel AI SDK test:', err);
  }
}

runTest();
