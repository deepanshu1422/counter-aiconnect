// What the page draws of the shopper's cart and orders, and the two changes the shopper makes by hand.

import { cartView, ordersView, runTool } from '../../../lib/tools.ts';
import { readState, stateCookie } from '../../../lib/session.ts';
import type { StoreState } from '../../../lib/store.ts';

const view = (state: StoreState) => ({ cart: cartView(state), orders: ordersView(state, Date.now()) });

export function GET(request: Request) {
  return Response.json(view(readState(request)), { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: Request) {
  // A JSON content type cannot be sent cross-origin without a preflight, which this route never answers.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return Response.json({ error: 'Send JSON.' }, { status: 415 });
  }
  const body = await request.json().catch(() => null) as { productId?: unknown; quantity?: unknown } | null;
  const result = runTool('set_cart_item', body, readState(request));
  if (result.isError || !result.state) {
    return Response.json({ error: result.data }, { status: 400 });
  }
  return Response.json(view(result.state), { headers: { 'set-cookie': stateCookie(result.state) } });
}
