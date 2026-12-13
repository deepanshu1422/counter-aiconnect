// The store as a stateless MCP server over Streamable HTTP, in the 2026-07-28 revision and the 2025 ones: one
// server per request. The shopper's state comes in with the request's cookie and leaves in the response's.

import { Server, createMcpHandler } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { readState, stateCookie } from './session.ts';
import type { StoreState } from './store.ts';
import { TOOLS, runTool } from './tools.ts';

export const SERVER_INFO = { name: 'counter-roasters', version: '1.0.0' };
const MAX_BODY_BYTES = 16 * 1024;

const definitions = TOOLS.map(({ name, title, description, annotations, schema }) => ({
  name, title, description, annotations,
  inputSchema: z.toJSONSchema(schema) as { type: 'object' },
}));

// The MCP specification asks a server to refuse a browser origin it does not allow. A client that is not a
// browser sends no Origin.
function originAllowed(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) {
    return true;
  }
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  return URL.canParse(origin) && new URL(origin).host === host;
}

export async function handleMcp(request: Request): Promise<Response> {
  if (!originAllowed(request)) {
    return new Response('Origin not allowed', { status: 403 });
  }
  const body = await request.text();
  if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
    return new Response('Request too large', { status: 413 });
  }

  let changed: StoreState | undefined;
  const state = readState(request);
  const handler = createMcpHandler(() => {
    const server = new Server(SERVER_INFO, { capabilities: { tools: {} } });
    server.setRequestHandler('tools/list', async () => ({ tools: definitions }));
    server.setRequestHandler('tools/call', async ({ params }) => {
      const result = runTool(params.name, params.arguments, changed ?? state);
      changed = result.state ?? changed;
      const text = typeof result.data === 'string' ? result.data : JSON.stringify(result.data);
      return { isError: result.isError, content: [{ type: 'text' as const, text }] };
    });
    return server;
  });

  const response = await handler.fetch(
    new Request(request.url, { method: 'POST', headers: request.headers, body }));
  // Read to the end before the cookie is set: a 2025 era answer streams, and the tool runs as it does.
  const payload = await response.arrayBuffer();

  const headers = new Headers(response.headers);
  headers.set('cache-control', 'no-store');
  if (changed) {
    headers.append('set-cookie', stateCookie(changed));
  }
  return new Response(payload.byteLength ? payload : null, { status: response.status, headers });
}
