import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface JsonRpcResponse {
  jsonrpc: string;
  id?: number;
  result?: Record<string, unknown>;
  error?: Record<string, unknown>;
}

function sendRpc(
  serverPath: string,
  messages: Array<Record<string, unknown>>
): Promise<JsonRpcResponse[]> {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(process.execPath, [serverPath], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const responses: JsonRpcResponse[] = [];
    let buffer = '';
    let stderr = '';

    const expectedResponses = messages.filter((m) => 'id' in m).length;

    child.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          responses.push(JSON.parse(trimmed) as JsonRpcResponse);
        } catch {
          // ignore non-JSON lines
        }
      }

      if (responses.length >= expectedResponses) {
        child.kill();
        resolvePromise(responses);
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', rejectPromise);
    child.on('close', () => {
      if (responses.length < expectedResponses) {
        rejectPromise(
          new Error(
            `MCP server exited early with ${responses.length}/${expectedResponses} responses. stderr: ${stderr}`
          )
        );
      }
    });

    for (const msg of messages) {
      child.stdin.write(`${JSON.stringify(msg)}\n`);
    }
  });
}

describe('strip-ai-watermarks-mcp stdio server', () => {
  const serverPath = resolve(__dirname, '../dist/index.js');

  it('lists tools and executes scan_watermarks & clean_watermarks over JSON-RPC', async () => {
    const responses = await sendRpc(serverPath, [
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'vitest-client', version: '1.0.0' },
        },
      },
      {
        jsonrpc: '2.0',
        method: 'notifications/initialized',
      },
      {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/list',
        params: {},
      },
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'clean_watermarks',
          arguments: {
            text: 'Hello\u200B\u202Fworld \u0430nd 👨‍👩‍👧‍👦',
          },
        },
      },
    ]);

    const listResp = responses.find((r) => r.id === 2);
    const tools = (listResp?.result?.tools as Array<{ name: string }>) ?? [];
    expect(tools.map((t) => t.name).sort()).toEqual([
      'clean_file_watermarks',
      'clean_watermarks',
      'scan_watermarks',
    ]);

    const callResp = responses.find((r) => r.id === 3);
    const content = (callResp?.result?.content as Array<{ text: string }>) ?? [];
    const payload = JSON.parse(content[0]?.text ?? '{}') as {
      removedCount: number;
      cleanedText: string;
    };

    expect(payload.removedCount).toBe(3);
    expect(payload.cleanedText).toBe('Hello world and 👨‍👩‍👧‍👦');
  });
});
