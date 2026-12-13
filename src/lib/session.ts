// The shopper's cart and orders travel in a signed, httpOnly cookie, so the store needs no database and a
// visitor cannot edit their own prices. A cookie that fails the signature check is read as an empty store.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { emptyState } from './store.ts';
import type { StoreState } from './store.ts';

export const COOKIE = 'counter_store';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (value) {
    return value;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET is not set');
  }
  return 'development-only-secret';
}

const sign = (payload: string): string => createHmac('sha256', secret()).update(payload).digest('base64url');

export function encodeState(state: StoreState): string {
  const payload = Buffer.from(JSON.stringify(state)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function decodeState(value: string | undefined): StoreState {
  const [payload, signature] = (value ?? '').split('.');
  if (!payload || !signature) {
    return emptyState();
  }
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return emptyState();
  }
  return JSON.parse(Buffer.from(payload, 'base64url').toString()) as StoreState;
}

export function readState(request: Request): StoreState {
  const cookie = request.headers.get('cookie') ?? '';
  const pair = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
  return decodeState(pair?.slice(COOKIE.length + 1));
}

export function stateCookie(state: StoreState): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE}=${encodeState(state)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}${secure}`;
}
