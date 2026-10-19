import { DynamicStructuredTool } from '@langchain/core/tools';
import {
  SearchNotesInputSchema,
  ReadTranscriptInputSchema,
  ListTasksInputSchema,
  CreateTasksInputSchema,
  SaveSummaryInputSchema,
} from './schemas';
import {
  executeSearchNotes,
  executeReadTranscript,
  executeListTasks,
  executeCreateTasks,
  executeSaveSummary,
} from './tools';

export const searchNotesLangChainTool = new DynamicStructuredTool({
  name: 'search_notes',
  description: 'Search through user voice notes by keyword in title, full transcript, tags, or folder.',
  schema: SearchNotesInputSchema,
  func: async (input) => {
    const res = await executeSearchNotes(input);
    return JSON.stringify(res, null, 2);
  },
});

export const readTranscriptLangChainTool = new DynamicStructuredTool({
  name: 'read_note_transcript',
  description: 'Retrieve the complete verbatim transcript and metadata for a specific voice note.',
  schema: ReadTranscriptInputSchema,
  func: async (input) => {
    const res = await executeReadTranscript(input);
    return JSON.stringify(res, null, 2);
  },
});

export const listTasksLangChainTool = new DynamicStructuredTool({
  name: 'list_tasks',
  description: 'Retrieve actionable tasks extracted from voice notes, optionally filtered by status.',
  schema: ListTasksInputSchema,
  func: async (input) => {
    const res = await executeListTasks(input);
    return JSON.stringify(res, null, 2);
  },
});

export const createTasksLangChainTool = new DynamicStructuredTool({
  name: 'create_tasks',
  description: 'Create one or more actionable tasks extracted from voice notes in Supabase.',
  schema: CreateTasksInputSchema,
  func: async (input) => {
    const res = await executeCreateTasks(input);
    return JSON.stringify(res, null, 2);
  },
});

export const saveSummaryLangChainTool = new DynamicStructuredTool({
  name: 'save_summary',
  description: 'Save or update an executive summary for a specific voice note.',
  schema: SaveSummaryInputSchema,
  func: async (input) => {
    const res = await executeSaveSummary(input);
    return JSON.stringify(res, null, 2);
  },
});

export const sadaLangChainTools = [
  searchNotesLangChainTool,
  readTranscriptLangChainTool,
  listTasksLangChainTool,
  createTasksLangChainTool,
  saveSummaryLangChainTool,
];
