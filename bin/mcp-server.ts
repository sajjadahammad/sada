#!/usr/bin/env tsx
import 'dotenv/config';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  SearchNotesInputSchema,
  ReadTranscriptInputSchema,
  ListTasksInputSchema,
  CreateTasksInputSchema,
  SaveSummaryInputSchema,
} from '../src/lib/mcp/schemas';
import {
  executeSearchNotes,
  executeReadTranscript,
  executeListTasks,
  executeCreateTasks,
  executeSaveSummary,
} from '../src/lib/mcp/tools';
import { listNotes, listTasks } from '../src/lib/workspace';

// The server uses the service-role key, so it must be pinned to exactly one user.
const USER_ID = process.env.SADA_USER_ID;
if (!USER_ID) {
  console.error('SADA_USER_ID (the auth.users uuid whose workspace to expose) is required.');
  process.exit(1);
}

const server = new McpServer({
  name: 'sada-mcp-server',
  version: '1.0.0',
});

// 1. Register Tools with type-safe Zod schemas
server.registerTool(
  'search_notes',
  {
    description: 'Search through user voice notes by keyword in title, full transcript, tags, or folder.',
    inputSchema: SearchNotesInputSchema.shape,
  },
  async (args) => {
    const res = await executeSearchNotes(args, USER_ID);
    return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
  }
);

server.registerTool(
  'read_note_transcript',
  {
    description: 'Retrieve the complete verbatim transcript and metadata for a specific voice note.',
    inputSchema: ReadTranscriptInputSchema.shape,
  },
  async (args) => {
    const res = await executeReadTranscript(args, USER_ID);
    return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
  }
);

server.registerTool(
  'list_tasks',
  {
    description: 'Retrieve actionable tasks extracted from voice notes, optionally filtered by status.',
    inputSchema: ListTasksInputSchema.shape,
  },
  async (args) => {
    const res = await executeListTasks(args, USER_ID);
    return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
  }
);

server.registerTool(
  'create_tasks',
  {
    description: 'Create one or more actionable tasks extracted from voice notes in Supabase.',
    inputSchema: CreateTasksInputSchema.shape,
  },
  async (args) => {
    const res = await executeCreateTasks(args, USER_ID);
    return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
  }
);

server.registerTool(
  'save_summary',
  {
    description: 'Save or update an executive summary for a specific voice note.',
    inputSchema: SaveSummaryInputSchema.shape,
  },
  async (args) => {
    const res = await executeSaveSummary(args, USER_ID);
    return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
  }
);

// 2. Register Resources
server.registerResource(
  'notes',
  'sada://notes',
  {
    title: 'Sada Voice Notes',
    description: 'All recorded voice notes, transcripts, and metadata',
    mimeType: 'application/json',
  },
  async (uri) => {
    const notes = await listNotes(USER_ID);
    return {
      contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(notes, null, 2) }],
    };
  }
);

server.registerResource(
  'tasks',
  'sada://tasks',
  {
    title: 'Sada Tasks',
    description: 'Actionable work items extracted from voice notes',
    mimeType: 'application/json',
  },
  async (uri) => {
    const tasks = await listTasks(USER_ID);
    return {
      contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(tasks, null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Sada MCP Stdio Server running on stdio.');
}

main().catch((err) => {
  console.error('Fatal MCP server error:', err);
  process.exit(1);
});
