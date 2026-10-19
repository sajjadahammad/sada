import { MultiServerMCPClient } from '@langchain/mcp-adapters';
import { tool } from 'ai';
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
    console.warn('Failed to initialize MultiServerMCPClient:', err);
    return null;
  }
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
        parameters: (lcTool.schema as unknown as z.ZodTypeAny) || z.object({}).passthrough(),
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
    console.warn('Could not load MCP tools from client:', err);
  }

  return aiSdkTools;
}
