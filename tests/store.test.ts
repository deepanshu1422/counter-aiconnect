import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeState, encodeState } from '../src/lib/session.ts';
import {
  SHIPS_AFTER_MS, StoreError, applyCoupon, cancelOrder, emptyState, placeOrder, refundOrder, setCartItem, statusOf,
  totalsOf,
} from '../src/lib/store.ts';

const two = () => setCartItem(emptyState(), 'house', 2);

test('totals add shipping under the free threshold and take the coupon first', () => {
  assert.deepEqual(totalsOf(two()), { subtotalCents: 2400, discountCents: 0, shippingCents: 450, totalCents: 2850 });
  const big = applyCoupon(setCartItem(emptyState(), 'house', 3), 'firstbrew');
  // 3600 minus 10% is 3240, under 3500, so shipping is still charged.
  assert.deepEqual(totalsOf(big), { subtotalCents: 3600, discountCents: 360, shippingCents: 450, totalCents: 3690 });
});

test('the cart refuses unknown products, bad quantities and more than the stock', () => {
  assert.throws(() => setCartItem(emptyState(), 'nope', 1), StoreError);
  assert.throws(() => setCartItem(emptyState(), 'house', 1.5), StoreError);
  assert.throws(() => setCartItem(emptyState(), 'house', 11), StoreError);
  assert.throws(() => setCartItem(emptyState(), 'sidamo', 1), /out of stock/);
  assert.throws(() => setCartItem(emptyState(), 'gesha', 5), /Only 4/);
});

test('an inherited property name is not a coupon', () => {
  assert.throws(() => applyCoupon(two(), 'constructor'), StoreError);
  assert.throws(() => applyCoupon(two(), '__proto__'), StoreError);
});

test('an order is refused when the total the shopper saw is not the total due', () => {
  assert.throws(() => placeOrder(two(), 2400, 0), /2850/);
  const placed = placeOrder(two(), 2850, 0);
  assert.equal(placed.orders[0]!.totalCents, 2850);
  assert.deepEqual(placed.cart, []);
});

test('an order is cancelled while processing, refunded once after it ships', () => {
  const placed = placeOrder(two(), 2850, 0);
  assert.throws(() => refundOrder(placed, 1001, 0), /processing/);
  assert.equal(statusOf(cancelOrder(placed, 1001, 0).orders[0]!, 0), 'cancelled');
  assert.throws(() => cancelOrder(placed, 1001, SHIPS_AFTER_MS), /shipped/);
  const refunded = refundOrder(placed, 1001, SHIPS_AFTER_MS);
  assert.throws(() => refundOrder(refunded, 1001, SHIPS_AFTER_MS), /refunded/);
});

test('a cookie the visitor edited reads as an empty store', () => {
  const cookie = encodeState(two());
  assert.deepEqual(decodeState(cookie), two());
  const forged = Buffer.from(JSON.stringify({ ...two(), coupon: 'FREE' })).toString('base64url');
  assert.deepEqual(decodeState(`${forged}.${cookie.split('.')[1]}`), emptyState());
  assert.deepEqual(decodeState('junk'), emptyState());
});
