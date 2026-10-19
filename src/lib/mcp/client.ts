import { MultiServerMCPClient } from '@langchain/mcp-adapters';
import { jsonSchema, tool } from 'ai';
import { logWarn } from '@/lib/log';
import { z } from 'zod';

export interface McpServerConfig {
  name: string;
  url?: string;
  command?: string;
  args?: string[];
  transport?: 'sse' | 'http' | 'stdio';
}

let mcpClientInstance: MultiServerMCPClient | null = null;

export function getMcpServersConfig(): Record<string, { url?: string; command?: string; args?: string[] }> {
  const envConfig = process.env.MCP_SERVERS;
  if (!envConfig) {
    return {};
  }

  try {
    const parsed = JSON.parse(envConfig);
    if (typeof parsed === 'object' && parsed !== null) {
      return parsed;
    }
  } catch {
    // If not JSON, check if single URL provided
    if (envConfig.startsWith('http')) {
      return {
        default_server: { url: envConfig },
      };
    }
  }

  return {};
}

export async function getMcpClient(): Promise<MultiServerMCPClient | null> {
  const servers = getMcpServersConfig();
  if (Object.keys(servers).length === 0) {
    return null;
  }

  if (mcpClientInstance) {
    return mcpClientInstance;
  }

  try {
    mcpClientInstance = new MultiServerMCPClient({
      servers,
    } as any);
    await mcpClientInstance.initializeConnections();
    return mcpClientInstance;
  } catch (err) {
    logWarn('mcp', 'Failed to initialize MultiServerMCPClient', { error: String(err) });
    return null;
  }
}

function toInputSchema(schema: unknown) {
  if (schema && typeof (schema as { safeParse?: unknown }).safeParse === 'function') return schema as z.ZodTypeAny;
  return jsonSchema((schema as Record<string, unknown>) ?? { type: 'object', properties: {} });
}

/**
 * Loads tools from external MCP servers and adapts them into AI SDK compatible tools.
 */
export async function getAdaptedMcpTools(): Promise<Record<string, any>> {
  const client = await getMcpClient();
  if (!client) {
    return {};
  }

  const aiSdkTools: Record<string, any> = {};

  try {
    const langchainTools = await client.getTools();
    for (const lcTool of langchainTools) {
      const toolName = lcTool.name;
      // Wrap LangChain MCP tool into Vercel AI SDK tool
      aiSdkTools[toolName] = tool({
        description: lcTool.description || `MCP Tool: ${toolName}`,
        // MCP servers publish JSON Schema; LangChain may also hand back a Zod object.
        inputSchema: toInputSchema(lcTool.schema),
        execute: async (args) => {
          try {
            const result = await lcTool.invoke(args);
            return result;
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'MCP Tool execution failed';
            return { error: msg };
          }
        },
      });
    }
  } catch (err) {
    logWarn('mcp', 'Could not load MCP tools from client', { error: String(err) });
  }

  return aiSdkTools;
}
