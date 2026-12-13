'use client';

import { useCallback, useEffect, useState } from 'react';
import type { cartView, ordersView } from '../lib/tools.ts';

export interface StoreView {
  cart: ReturnType<typeof cartView>;
  orders: ReturnType<typeof ordersView>;
}

export function useStore() {
  const [store, setStore] = useState<StoreView | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const response = await fetch('/api/store');
    setStore(await response.json() as StoreView);
  }, []);

  const setQuantity = useCallback(async (productId: string, quantity: number) => {
    const response = await fetch('/api/store', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId, quantity }),
    });
    const body = await response.json() as StoreView & { error?: string };
    setError(response.ok ? null : body.error ?? 'That did not work.');
    if (response.ok) {
      setStore(body);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { store, error, refresh, setQuantity };
}
