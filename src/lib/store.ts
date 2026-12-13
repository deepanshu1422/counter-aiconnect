// The cart and order rules, as pure functions over a small state. Nothing here knows about MCP, cookies or
// React, so every rule that moves money is testable on its own. Each operation returns a new state.

import { findProduct } from './catalog.ts';

export const MAX_QUANTITY = 10;
export const MAX_ORDERS = 8;
export const SHIPS_AFTER_MS = 2 * 60 * 1000;
export const FREE_SHIPPING_CENTS = 3500;
export const SHIPPING_CENTS = 450;
export const COUPONS: Record<string, number> = { FIRSTBREW: 10 };

export interface Line {
  productId: string;
  quantity: number;
}

export interface Order {
  id: number;
  lines: Line[];
  totalCents: number;
  placedAt: number;
  closed?: 'cancelled' | 'refunded';
}

export interface StoreState {
  cart: Line[];
  coupon?: string;
  orders: Order[];
  nextOrderId: number;
}

export type OrderStatus = 'processing' | 'shipped' | 'cancelled' | 'refunded';

// A refusal the shopper, or their model, can read and act on. It is never a server fault.
export class StoreError extends Error {}

export const emptyState = (): StoreState => ({ cart: [], orders: [], nextOrderId: 1001 });

export const statusOf = (order: Order, now: number): OrderStatus => (
  order.closed ?? (now - order.placedAt < SHIPS_AFTER_MS ? 'processing' : 'shipped')
);

export function totalsOf(state: StoreState) {
  const subtotalCents = state.cart.reduce(
    (sum, line) => sum + (findProduct(line.productId)?.priceCents ?? 0) * line.quantity, 0);
  const percent = state.coupon ? COUPONS[state.coupon] ?? 0 : 0;
  const discountCents = Math.round((subtotalCents * percent) / 100);
  const due = subtotalCents - discountCents;
  const shippingCents = due === 0 || due >= FREE_SHIPPING_CENTS ? 0 : SHIPPING_CENTS;
  return { subtotalCents, discountCents, shippingCents, totalCents: due + shippingCents };
}

export function setCartItem(state: StoreState, productId: string, quantity: number): StoreState {
  const product = findProduct(productId);
  if (!product) {
    throw new StoreError(`No product has the id "${productId}". Search the catalog for the right id.`);
  }
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_QUANTITY) {
    throw new StoreError(`Quantity must be a whole number from 0 to ${MAX_QUANTITY}.`);
  }
  if (quantity > product.stock) {
    throw new StoreError(product.stock === 0
      ? `${product.name} is out of stock.`
      : `Only ${product.stock} of ${product.name} are in stock.`);
  }
  const known = state.cart.some((line) => line.productId === productId);
  const cart = known
    ? state.cart.map((line) => (line.productId === productId ? { productId, quantity } : line))
    : [...state.cart, { productId, quantity }];
  return { ...state, cart: cart.filter((line) => line.quantity > 0) };
}

export function applyCoupon(state: StoreState, code: string): StoreState {
  const coupon = code.trim().toUpperCase();
  if (!Object.hasOwn(COUPONS, coupon)) {
    throw new StoreError(`"${code}" is not a valid code.`);
  }
  return { ...state, coupon };
}

// The caller states the total it showed the shopper. A different total means the shopper approved something else,
// so the order is refused instead of charged.
export function placeOrder(state: StoreState, expectedTotalCents: number, now: number): StoreState {
  if (state.cart.length === 0) {
    throw new StoreError('The cart is empty.');
  }
  const { totalCents } = totalsOf(state);
  if (totalCents !== expectedTotalCents) {
    throw new StoreError(
      `The total is ${totalCents} cents, not ${expectedTotalCents}. Show the shopper the cart again and ask.`);
  }
  const order: Order = { id: state.nextOrderId, lines: state.cart, totalCents, placedAt: now };
  return {
    cart: [],
    orders: [order, ...state.orders].slice(0, MAX_ORDERS),
    nextOrderId: state.nextOrderId + 1,
  };
}

function closeOrder(
  state: StoreState, orderId: number, from: OrderStatus, closed: 'cancelled' | 'refunded', now: number,
): StoreState {
  const order = state.orders.find((candidate) => candidate.id === orderId);
  if (!order) {
    throw new StoreError(`There is no order ${orderId}.`);
  }
  const status = statusOf(order, now);
  if (status !== from) {
    throw new StoreError(`Order ${orderId} is ${status}. Only a ${from} order can be ${closed}.`);
  }
  return { ...state, orders: state.orders.map((item) => (item.id === orderId ? { ...item, closed } : item)) };
}

export const cancelOrder = (state: StoreState, orderId: number, now: number): StoreState => (
  closeOrder(state, orderId, 'processing', 'cancelled', now)
);

export const refundOrder = (state: StoreState, orderId: number, now: number): StoreState => (
  closeOrder(state, orderId, 'shipped', 'refunded', now)
);
