// The server as a real MCP client sees it, through the SDK's own McpToolSource.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { McpToolSource, discoverMcpServer, isToolError } from '@tensorpass/aiconnect';
import { handleMcp } from '../src/lib/mcp.ts';
import { searchHelp } from '../src/lib/help.ts';
import { validPicks } from '../src/lib/gift.ts';
import { AI_CATALOG_TYPE, SERVER_CARD_TYPE, serverCard } from '../src/lib/discovery.ts';

const ORIGIN = 'https://counter.test';

// A browser's cookie jar around the handler.
function shopper() {
  let cookie = '';
  const send = async (url: string | URL, init?: RequestInit) => {
    const request = new Request(url, init);
    if (request.method !== 'POST') {
      return new Response(null, { status: 405 });
    }
    if (cookie) {
      request.headers.set('cookie', cookie);
    }
    const response = await handleMcp(request);
    cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie;
    return response;
  };
  return new McpToolSource(`${ORIGIN}/api/mcp`, 'test', { fetch: send });
}

test('the tools are listed with the hints approval reads', async () => {
  const tools = await shopper().listTools();
  const hints = Object.fromEntries(tools.map((tool) => [tool.name, tool.annotations?.readOnlyHint]));
  assert.equal(hints.search_products, true);
  assert.equal(hints.place_order, false);
  assert.equal(tools.length, 9);
});

test('a cart filled through MCP is bought at its total and kept between requests', async () => {
  const source = shopper();
  await source.callTool('set_cart_item', { productId: 'house', quantity: 2 });
  const cart = JSON.parse(await source.callTool('view_cart', {}) as string);
  assert.equal(cart.totalCents, 2850);
  const order = JSON.parse(await source.callTool('place_order', { expectedTotalCents: 2850 }) as string);
  assert.equal(order.order.orderId, 1001);
  const listed = JSON.parse(await source.callTool('list_orders', {}) as string);
  assert.equal(listed.orders[0].status, 'processing');
});

test('wrong argument types and broken rules come back as tool errors, not as changes', async () => {
  const source = shopper();
  for (const [name, args] of [
    ['set_cart_item', { productId: 'house', quantity: '2' }],
    ['set_cart_item', { productId: 'house', quantity: 2, price: 1 }],
    ['place_order', { expectedTotalCents: 100 }],
    ['nope', {}],
  ] as const) {
    assert.ok(isToolError(await source.callTool(name, args) as string), `${name} ${JSON.stringify(args)}`);
  }
  assert.deepEqual(JSON.parse(await source.callTool('view_cart', {}) as string).lines, []);
});

test('another website cannot call the server from a browser', async () => {
  const response = await handleMcp(new Request(`${ORIGIN}/api/mcp`, {
    method: 'POST', headers: { origin: 'https://evil.test', host: 'counter.test' }, body: '{}',
  }));
  assert.equal(response.status, 403);
});

test('the server is discovered from the AI catalog', async () => {
  const documents: Record<string, [string, unknown]> = {
    [`${ORIGIN}/.well-known/ai-catalog.json`]: [AI_CATALOG_TYPE,
      { entries: [{ type: SERVER_CARD_TYPE, url: `${ORIGIN}/mcp-card` }] }],
    [`${ORIGIN}/mcp-card`]: [SERVER_CARD_TYPE, serverCard(ORIGIN)],
  };
  const found = await discoverMcpServer({
    origin: ORIGIN,
    fetch: async (url) => new Response(JSON.stringify(documents[String(url)]![1])),
  });
  assert.equal(found?.endpoint, `${ORIGIN}/api/mcp`);
});

test('help search ranks the right article first', () => {
  assert.equal(searchHelp('how do I get a refund')[0]?.id, 'refunds');
  assert.equal(searchHelp('cold brew ratio')[0]?.id, 'coldbrew');
  assert.deepEqual(searchHelp('zzz'), []);
});

test('a gift pick the model invented, sold out or over budget is dropped', () => {
  const picks = ['house', 'house', 'sidamo', 'gesha', 'made-up'].map((productId) => ({ productId, why: 'x' }));
  assert.deepEqual(validPicks(picks, 20).map((pick) => pick.product.id), ['house']);
});

test('a shopper who asks for fruity pour over finds coffees', async () => {
  const found = JSON.parse(await shopper().callTool('search_products', { text: 'fruity', brew: 'filter' }) as string);
  assert.deepEqual(found.products.map((product: { id: string }) => product.id), ['yirga', 'huila', 'sidamo']);
});
