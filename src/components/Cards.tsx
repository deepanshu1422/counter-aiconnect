// What the chat draws under an answer and on an approval card, from the store's own data rather than the model's
// words.

import type { ReactNode } from 'react';
import type { ChatTurn } from '@tensorpass/aiconnect-react';
import type { ToolCall } from '@tensorpass/aiconnect';
import { findProduct, money } from '../lib/catalog.ts';
import type { StoreView } from './storeData.ts';
import { Bag } from './Bag.tsx';

// The ids of the products the turn's searches returned. A result that is not the expected JSON draws nothing.
function foundIds(turn: ChatTurn): string[] {
  return turn.tools.filter((tool) => tool.call.name === 'search_products' && tool.result).flatMap((tool) => {
    try {
      const data = JSON.parse(tool.result!) as { products?: { id: string }[] };
      return data.products?.map((product) => product.id) ?? [];
    } catch {
      return [];
    }
  });
}

export function toolCards(turn: ChatTurn, add: (productId: string) => void): ReactNode {
  // A search made on the way to changing the cart or an order is a lookup, and its cards would push the approval
  // card out of sight. Only a turn that browses draws them.
  if (turn.tools.some((tool) => tool.call.name !== 'search_products' && tool.call.name !== 'search_help')) {
    return null;
  }
  const products = [...new Set(foundIds(turn))].slice(0, 4).map(findProduct).filter((item) => item !== undefined);
  if (products.length === 0) {
    return null;
  }
  return (
    <div className="cards">
      {products.map((product) => (
        <div key={product.id} className="card">
          <Bag color={product.color} label={product.name} />
          <strong>{product.name}</strong>
          <span>{money(product.priceCents)} · {product.grams} g</span>
          <button type="button" disabled={product.stock === 0} onClick={() => add(product.id)}>
            {product.stock === 0 ? 'Sold out' : 'Add to cart'}
          </button>
        </div>
      ))}
    </div>
  );
}

export function approvalSummary(call: ToolCall, store: StoreView | null): ReactNode {
  if (call.name === 'place_order' && store) {
    return (
      <div className="summary">
        {store.cart.lines.map((line) => <div key={line.productId}>{line.quantity} × {line.name}</div>)}
        <div>Discount {money(store.cart.discountCents)} · Shipping {money(store.cart.shippingCents)}</div>
        <strong>You pay {store.cart.total}</strong>
        {call.arguments.expectedTotalCents !== store.cart.totalCents
          ? <div className="warn">The assistant expects a different total. The store will refuse this order.</div>
          : null}
      </div>
    );
  }
  const order = store?.orders.find((item) => item.orderId === call.arguments.orderId);
  if (order) {
    return (
      <div className="summary">
        <strong>Order {order.orderId} · {order.total}</strong>
        <div>{order.lines.map((line) => `${line.quantity} × ${line.name}`).join(', ')}</div>
        {typeof call.arguments.reason === 'string' ? <div>Reason: {call.arguments.reason}</div> : null}
      </div>
    );
  }
  return undefined;
}
