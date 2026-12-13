// MCP discovery (SEP-2127), which lets the TensorPass app and other clients find the store's tools.

import { AI_CATALOG_TYPE, SERVER_CARD_TYPE } from '../../../lib/discovery.ts';

export function GET(request: Request) {
  const origin = new URL(request.url).origin;
  return new Response(JSON.stringify({
    specVersion: '1.0',
    entries: [{
      identifier: 'urn:air:counter-roasters:mcp', type: SERVER_CARD_TYPE, url: `${origin}/mcp-card`,
    }],
  }), { headers: { 'content-type': AI_CATALOG_TYPE, 'access-control-allow-origin': '*' } });
}
