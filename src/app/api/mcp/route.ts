import { NextRequest, NextResponse } from 'next/server';
import { SADA_MCP_TOOLS, executeMcpTool } from '@/lib/mcp/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const host = req.headers.get('host') || 'localhost:3000';
  const protocol = req.headers.get('x-forwarded-proto') || 'http';
  const baseUrl = `${protocol}://${host}`;

  return NextResponse.json({
    name: 'sada-mcp-server',
    version: '1.0.0',
    description: 'Model Context Protocol (MCP) server for Sada Arabic & English voice notes and task workspace.',
    protocolVersion: '2024-11-05',
    capabilities: {
      tools: true,
      resources: true,
      prompts: false,
    },
    endpoints: {
      mcp: `${baseUrl}/api/mcp`,
      sse: `${baseUrl}/api/mcp/sse`,
    },
    tools: SADA_MCP_TOOLS,
    resources: [
      {
        uri: 'sada://notes',
        name: 'Sada Voice Notes',
        description: 'All recorded voice notes, transcripts, and metadata in the current workspace.',
        mimeType: 'application/json',
      },
      {
        uri: 'sada://tasks',
        name: 'Sada Tasks',
        description: 'Actionable work items extracted from voice notes.',
        mimeType: 'application/json',
      },
    ],
    clientConfigExample: {
      mcpServers: {
        sada: {
          url: `${baseUrl}/api/mcp`,
        },
      },
    },
  });
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error: Invalid JSON' },
      },
      { status: 400 }
    );
  }

  const { jsonrpc = '2.0', id = null, method, params = {} } = body as {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  };

  let userId: string | null = null;
  try {
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const admin = createAdminClient();
      const { data: { user } } = await admin.auth.getUser(token);
      userId = user?.id || null;
    } else {
      const authClient = await createClient();
      const { data: { user } } = await authClient.auth.getUser();
      userId = user?.id || null;
    }
  } catch {
    // optional auth
  }

  // 1. MCP Initialization
  if (method === 'initialize') {
    return NextResponse.json({
      jsonrpc,
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: {
          tools: {},
          resources: {},
        },
        serverInfo: {
          name: 'sada-mcp-server',
          version: '1.0.0',
        },
      },
    });
  }

  // 2. Ping
  if (method === 'ping') {
    return NextResponse.json({ jsonrpc, id, result: {} });
  }

  // 3. List Tools
  if (method === 'tools/list') {
    return NextResponse.json({
      jsonrpc,
      id,
      result: {
        tools: SADA_MCP_TOOLS,
      },
    });
  }

  // 4. Call Tool
  if (method === 'tools/call') {
    const toolName = params.name as string;
    const toolArgs = (params.arguments || {}) as Record<string, unknown>;

    if (!toolName) {
      return NextResponse.json(
        {
          jsonrpc,
          id,
          error: { code: -32602, message: 'Missing tool name in params' },
        },
        { status: 400 }
      );
    }

    try {
      const toolOutput = await executeMcpTool(toolName, toolArgs, userId);
      return NextResponse.json({
        jsonrpc,
        id,
        result: {
          content: [
            {
              type: 'text',
              text: JSON.stringify(toolOutput, null, 2),
            },
          ],
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Tool execution failed';
      return NextResponse.json({
        jsonrpc,
        id,
        result: {
          content: [
            {
              type: 'text',
              text: `Error executing tool '${toolName}': ${msg}`,
            },
          ],
          isError: true,
        },
      });
    }
  }

  // 5. List Resources
  if (method === 'resources/list') {
    return NextResponse.json({
      jsonrpc,
      id,
      result: {
        resources: [
          {
            uri: 'sada://notes',
            name: 'Voice Notes',
            description: 'All recorded voice notes, transcripts, and metadata',
            mimeType: 'application/json',
          },
          {
            uri: 'sada://tasks',
            name: 'Tasks',
            description: 'Actionable work items extracted from voice notes',
            mimeType: 'application/json',
          },
        ],
      },
    });
  }

  // 6. Read Resource
  if (method === 'resources/read') {
    const uri = params.uri as string;
    const supabase = createAdminClient();

    if (uri === 'sada://notes') {
      try {
        let q = supabase.from('notes').select('*').order('created_at', { ascending: false });
        if (userId) q = q.or(`user_id.eq.${userId},user_id.is.null`);
        const { data: notes } = await q;
        return NextResponse.json({
          jsonrpc,
          id,
          result: {
            contents: [
              {
                uri,
                mimeType: 'application/json',
                text: JSON.stringify(notes || [], null, 2),
              },
            ],
          },
        });
      } catch (err: unknown) {
        return NextResponse.json({
          jsonrpc,
          id,
          error: { code: -32000, message: 'Failed to read notes resource' },
        });
      }
    }

    if (uri === 'sada://tasks') {
      try {
        let q = supabase.from('tasks').select('*').order('created_at', { ascending: false });
        if (userId) q = q.or(`user_id.eq.${userId},user_id.is.null`);
        const { data: tasks } = await q;
        return NextResponse.json({
          jsonrpc,
          id,
          result: {
            contents: [
              {
                uri,
                mimeType: 'application/json',
                text: JSON.stringify(tasks || [], null, 2),
              },
            ],
          },
        });
      } catch (err: unknown) {
        return NextResponse.json({
          jsonrpc,
          id,
          error: { code: -32000, message: 'Failed to read tasks resource' },
        });
      }
    }

    return NextResponse.json({
      jsonrpc,
      id,
      error: { code: -32602, message: `Resource not found: ${uri}` },
    });
  }

  return NextResponse.json({
    jsonrpc,
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}
