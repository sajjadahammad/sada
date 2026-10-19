import { z } from 'zod';
import { JsonSchemaObject } from './types';

// 1. search_notes
export const SearchNotesInputSchema = z.object({
  query: z.string().describe('Keyword, client name, topic, or search term in Arabic or English'),
});
export type SearchNotesInput = z.infer<typeof SearchNotesInputSchema>;

export const SearchNotesOutputSchema = z.object({
  count: z.number(),
  query: z.string(),
  results: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      preview: z.string(),
      folder: z.string().optional(),
      tags: z.array(z.string()).optional(),
      created_at: z.string().optional(),
    })
  ),
});
export type SearchNotesOutput = z.infer<typeof SearchNotesOutputSchema>;

// 2. read_note_transcript
export const ReadTranscriptInputSchema = z.object({
  noteId: z.string().describe('The unique ID of the voice note (e.g., note_mvduqydf)'),
});
export type ReadTranscriptInput = z.infer<typeof ReadTranscriptInputSchema>;

export const ReadTranscriptOutputSchema = z.object({
  id: z.string(),
  title: z.string(),
  language: z.string().optional(),
  duration_seconds: z.number().optional(),
  full_transcript: z.string(),
  segments: z.array(z.any()).optional(),
  summary: z.string().optional(),
  error: z.string().optional(),
});
export type ReadTranscriptOutput = z.infer<typeof ReadTranscriptOutputSchema>;

// 3. list_tasks
export const ListTasksInputSchema = z.object({
  status: z
    .enum(['all', 'pending', 'in_progress', 'completed'])
    .optional()
    .default('all')
    .describe('Filter tasks by status'),
});
export type ListTasksInput = z.infer<typeof ListTasksInputSchema>;

export const ListTasksOutputSchema = z.object({
  count: z.number(),
  tasks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.string(),
      due_date: z.string().nullable().optional(),
      source_note_id: z.string().nullable().optional(),
      source_excerpt: z.string().nullable().optional(),
      created_at: z.string().optional(),
    })
  ),
});
export type ListTasksOutput = z.infer<typeof ListTasksOutputSchema>;

// 4. create_tasks
export const CreateTasksInputSchema = z.object({
  tasks: z
    .array(
      z.object({
        title: z.string().describe('Action item title in English or Arabic'),
        due_date: z.string().optional().describe('Deadline or delivery date'),
        source_note_id: z.string().optional().describe('Source voice note ID'),
        source_excerpt: z.string().optional().describe('Exact quote or transcript excerpt'),
      })
    )
    .describe('Array of tasks to create'),
});
export type CreateTasksInput = z.infer<typeof CreateTasksInputSchema>;

export const CreateTasksOutputSchema = z.object({
  created_count: z.number(),
  tasks: z.array(z.any()),
});
export type CreateTasksOutput = z.infer<typeof CreateTasksOutputSchema>;

// 5. save_summary
export const SaveSummaryInputSchema = z.object({
  noteId: z.string().describe('Target voice note ID'),
  summary: z.string().describe('Executive summary in English or Arabic'),
});
export type SaveSummaryInput = z.infer<typeof SaveSummaryInputSchema>;

export const SaveSummaryOutputSchema = z.object({
  success: z.boolean().optional(),
  noteId: z.string(),
  summary: z.string(),
  error: z.string().optional(),
});
export type SaveSummaryOutput = z.infer<typeof SaveSummaryOutputSchema>;

// Raw JSON schemas for MCP Protocol spec compliance
export const MCP_TOOL_SCHEMAS: Record<
  string,
  { inputSchema: JsonSchemaObject; outputSchema: JsonSchemaObject }
> = {
  search_notes: {
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Keyword, client name, topic, or search term in Arabic or English',
        },
      },
      required: ['query'],
    },
    outputSchema: {
      type: 'object',
      properties: {
        count: { type: 'number' },
        query: { type: 'string' },
        results: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              preview: { type: 'string' },
              folder: { type: 'string' },
              tags: { type: 'array', items: { type: 'string' } },
              created_at: { type: 'string' },
            },
          },
        },
      },
      required: ['count', 'results'],
    },
  },
  read_note_transcript: {
    inputSchema: {
      type: 'object',
      properties: {
        noteId: {
          type: 'string',
          description: 'The unique ID of the voice note',
        },
      },
      required: ['noteId'],
    },
    outputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        title: { type: 'string' },
        language: { type: 'string' },
        duration_seconds: { type: 'number' },
        full_transcript: { type: 'string' },
        segments: { type: 'array', items: { type: 'object' } },
        summary: { type: 'string' },
      },
      required: ['id', 'full_transcript'],
    },
  },
  list_tasks: {
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['all', 'pending', 'in_progress', 'completed'],
          description: 'Filter tasks by status',
        },
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        count: { type: 'number' },
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              status: { type: 'string' },
              due_date: { type: 'string' },
              source_note_id: { type: 'string' },
            },
          },
        },
      },
      required: ['count', 'tasks'],
    },
  },
  create_tasks: {
    inputSchema: {
      type: 'object',
      properties: {
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              due_date: { type: 'string' },
              source_note_id: { type: 'string' },
              source_excerpt: { type: 'string' },
            },
            required: ['title'],
          },
        },
      },
      required: ['tasks'],
    },
    outputSchema: {
      type: 'object',
      properties: {
        created_count: { type: 'number' },
        tasks: { type: 'array', items: { type: 'object' } },
      },
      required: ['created_count', 'tasks'],
    },
  },
  save_summary: {
    inputSchema: {
      type: 'object',
      properties: {
        noteId: { type: 'string' },
        summary: { type: 'string' },
      },
      required: ['noteId', 'summary'],
    },
    outputSchema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        noteId: { type: 'string' },
        summary: { type: 'string' },
      },
      required: ['noteId', 'summary'],
    },
  },
};
