// The store's tools: what the visitor's model may read and do. Each tool has a zod schema, so an argument of the
// wrong type is refused before any rule runs, and the MCP hints that decide which calls need the visitor's
// approval.

import { z } from 'zod';
import { findProduct, money, searchProducts } from './catalog.ts';
import type { Product } from './catalog.ts';
import { searchHelp } from './help.ts';
import {
  MAX_QUANTITY, StoreError, applyCoupon, cancelOrder, placeOrder, refundOrder, setCartItem, statusOf, totalsOf,
} from './store.ts';
import type { StoreState } from './store.ts';

export interface Outcome {
  data: unknown;
  // Set only when the call changed the store.
  state?: StoreState;
}

export interface StoreTool {
  name: string;
  title: string;
  description: string;
  annotations: { readOnlyHint: boolean; destructiveHint: boolean; idempotentHint: boolean; openWorldHint: false };
  schema: z.ZodType;
  run: (args: never, state: StoreState, now: number) => Outcome;
}

const describe = (product: Product) => ({
  id: product.id, name: product.name, origin: product.origin, roast: product.roast, brews: product.brews,
  notes: product.notes, price: money(product.priceCents), priceCents: product.priceCents, grams: product.grams,
  inStock: product.stock,
});

export function cartView(state: StoreState) {
  const totals = totalsOf(state);
  return {
    lines: state.cart.map((line) => ({ ...line, name: findProduct(line.productId)?.name })),
    coupon: state.coupon ?? null,
    ...totals,
    total: money(totals.totalCents),
  };
}

export function ordersView(state: StoreState, now: number) {
  return state.orders.map((order) => ({
    orderId: order.id,
    status: statusOf(order, now),
    total: money(order.totalCents),
    totalCents: order.totalCents,
    lines: order.lines.map((line) => ({ ...line, name: findProduct(line.productId)?.name })),
  }));
}

function tool<S extends z.ZodType>(definition: {
  name: string;
  title: string;
  description: string;
  schema: S;
  writes?: 'safe' | 'destructive';
  run: (args: z.infer<S>, state: StoreState, now: number) => Outcome;
}): StoreTool {
  const { writes, ...rest } = definition;
  return {
    ...rest,
    annotations: {
      readOnlyHint: !writes,
      destructiveHint: writes === 'destructive',
      idempotentHint: !writes,
      openWorldHint: false,
    },
    run: definition.run as StoreTool['run'],
  };
}

const orderId = z.number().int().positive().describe('The order number, from list_orders.');

export const TOOLS: readonly StoreTool[] = [
  tool({
    name: 'search_products', title: 'Search the coffees',
    description: 'Search the catalog. Every filter is optional; call with none to list all coffees.',
    schema: z.strictObject({
      text: z.string().max(80).optional().describe('Every word must match an origin, name or tasting note, such as "fruity" or "Ethiopia".'),
      roast: z.enum(['light', 'medium', 'dark']).optional(),
      brew: z.enum(['espresso', 'filter', 'french press', 'cold brew', 'moka pot']).optional(),
      maxPriceCents: z.number().int().positive().optional().describe('US cents, so $15 is 1500.'),
    }),
    run: (args) => ({ data: { products: searchProducts(args).map(describe) } }),
  }),
  tool({
    name: 'search_help', title: 'Read the help articles',
    description: 'Search shipping, refund, discount and brewing articles. Answer policy questions only from these.',
    schema: z.strictObject({ query: z.string().min(1).max(200) }),
    run: (args) => ({ data: { articles: searchHelp(args.query) } }),
  }),
  tool({
    name: 'view_cart', title: 'View the cart',
    description: 'The cart with its discount, shipping and total in cents.',
    schema: z.strictObject({}),
    run: (_args, state) => ({ data: cartView(state) }),
  }),
  tool({
    name: 'set_cart_item', title: 'Change the cart', writes: 'safe',
    description: 'Set how many bags of one coffee the cart holds. 0 removes it.',
    schema: z.strictObject({
      productId: z.string().max(40),
      quantity: z.number().int().min(0).max(MAX_QUANTITY),
    }),
    run: (args, state) => {
      const next = setCartItem(state, args.productId, args.quantity);
      return { data: cartView(next), state: next };
    },
  }),
  tool({
    name: 'apply_coupon', title: 'Apply a discount code', writes: 'safe',
    description: 'Apply a discount code to the cart.',
    schema: z.strictObject({ code: z.string().min(1).max(20) }),
    run: (args, state) => {
      const next = applyCoupon(state, args.code);
      return { data: cartView(next), state: next };
    },
  }),
  tool({
    name: 'place_order', title: 'Place the order', writes: 'destructive',
    description: 'Buy what the cart holds. Call view_cart first and pass its totalCents as expectedTotalCents.',
    schema: z.strictObject({ expectedTotalCents: z.number().int().positive() }),
    run: (args, state, now) => {
      const next = placeOrder(state, args.expectedTotalCents, now);
      return { data: { order: ordersView(next, now)[0] }, state: next };
    },
  }),
  tool({
    name: 'list_orders', title: 'Look up your orders',
    description: "The shopper's recent orders with their status: processing, shipped, cancelled or refunded.",
    schema: z.strictObject({}),
    run: (_args, state, now) => ({ data: { orders: ordersView(state, now) } }),
  }),
  tool({
    name: 'cancel_order', title: 'Cancel an order', writes: 'destructive',
    description: 'Cancel an order that is still processing.',
    schema: z.strictObject({ orderId }),
    run: (args, state, now) => {
      const next = cancelOrder(state, args.orderId, now);
      return { data: { orders: ordersView(next, now) }, state: next };
    },
  }),
  tool({
    name: 'request_refund', title: 'Refund an order', writes: 'destructive',
    description: 'Refund a shipped order. State what went wrong.',
    schema: z.strictObject({ orderId, reason: z.string().min(3).max(200) }),
    run: (args, state, now) => {
      const next = refundOrder(state, args.orderId, now);
      return { data: { orders: ordersView(next, now) }, state: next };
    },
  }),
];

export interface CallResult extends Outcome {
  isError: boolean;
}

// Runs one call. A bad argument or a broken store rule comes back as a readable error result; anything else is a
// fault of this server and is thrown.
export function runTool(name: string, args: unknown, state: StoreState, now = Date.now()): CallResult {
  const found = TOOLS.find((candidate) => candidate.name === name);
  if (!found) {
    return { isError: true, data: `Unknown tool ${name}` };
  }
  const parsed = found.schema.safeParse(args ?? {});
  if (!parsed.success) {
    return { isError: true, data: `Invalid arguments. ${z.prettifyError(parsed.error)}` };
  }
  try {
    return { isError: false, ...found.run(parsed.data as never, state, now) };
  } catch (error) {
    if (error instanceof StoreError) {
      return { isError: true, data: error.message };
    }
    throw error;
  }
}
