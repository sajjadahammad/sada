import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sessionId = `mcp_sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const textEncoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Send initial endpoint event as required by MCP SSE specification
      const endpointUri = `/api/mcp?sessionId=${sessionId}`;
      controller.enqueue(textEncoder.encode(`event: endpoint\ndata: ${endpointUri}\n\n`));

      // Keepalive ping every 15s
      const timer = setInterval(() => {
        try {
          controller.enqueue(textEncoder.encode(`: keepalive\n\n`));
        } catch {
          clearInterval(timer);
        }
      }, 15000);

      req.signal.addEventListener('abort', () => {
        clearInterval(timer);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
