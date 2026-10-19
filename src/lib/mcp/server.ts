import { McpToolDefinition } from './types';
import { MCP_TOOL_SCHEMAS } from './schemas';
import {
  executeSearchNotes,
  executeReadTranscript,
  executeListTasks,
  executeCreateTasks,
  executeSaveSummary,
} from './tools';

export const SADA_MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'search_notes',
    description: 'Search through user voice notes by keyword in title, full transcript, tags, or folder.',
    inputSchema: MCP_TOOL_SCHEMAS.search_notes.inputSchema,
    outputSchema: MCP_TOOL_SCHEMAS.search_notes.outputSchema,
  },
  {
    name: 'read_note_transcript',
    description: 'Retrieve the complete verbatim transcript and metadata for a specific voice note.',
    inputSchema: MCP_TOOL_SCHEMAS.read_note_transcript.inputSchema,
    outputSchema: MCP_TOOL_SCHEMAS.read_note_transcript.outputSchema,
  },
  {
    name: 'list_tasks',
    description: 'Retrieve actionable tasks extracted from voice notes, optionally filtered by status.',
    inputSchema: MCP_TOOL_SCHEMAS.list_tasks.inputSchema,
    outputSchema: MCP_TOOL_SCHEMAS.list_tasks.outputSchema,
  },
  {
    name: 'create_tasks',
    description: 'Create one or more actionable tasks extracted from voice notes in Supabase.',
    inputSchema: MCP_TOOL_SCHEMAS.create_tasks.inputSchema,
    outputSchema: MCP_TOOL_SCHEMAS.create_tasks.outputSchema,
  },
  {
    name: 'save_summary',
    description: 'Save or update an executive summary for a specific voice note.',
    inputSchema: MCP_TOOL_SCHEMAS.save_summary.inputSchema,
    outputSchema: MCP_TOOL_SCHEMAS.save_summary.outputSchema,
  },
];

export async function executeMcpTool(
  name: string,
  args: Record<string, unknown>,
  userId: string
): Promise<unknown> {
  switch (name) {
    case 'search_notes':
      return executeSearchNotes(args as Parameters<typeof executeSearchNotes>[0], userId);
    case 'read_note_transcript':
      return executeReadTranscript(args as Parameters<typeof executeReadTranscript>[0], userId);
    case 'list_tasks':
      return executeListTasks(args as Parameters<typeof executeListTasks>[0], userId);
    case 'create_tasks':
      return executeCreateTasks(args as Parameters<typeof executeCreateTasks>[0], userId);
    case 'save_summary':
      return executeSaveSummary(args as Parameters<typeof executeSaveSummary>[0], userId);
    default:
      throw new Error(`Unknown MCP tool: ${name}`);
  }
}
