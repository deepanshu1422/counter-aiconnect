'use client';

import { useCallback, useMemo, useState } from 'react';
import { AiChatInline } from '@tensorpass/aiconnect-react';
import type { ApprovalPolicy } from '@tensorpass/aiconnect';
import { PRODUCTS, money } from '../lib/catalog.ts';
import { observedTools } from '../lib/observedTools.ts';
import type { Activity } from '../lib/observedTools.ts';
import { Bag } from './Bag.tsx';
import { approvalSummary, toolCards } from './Cards.tsx';
import { useStore } from './storeData.ts';

const SYSTEM = `You are the counter assistant of Counter Roasters, a small coffee roaster.
Use the tools for every fact about products, prices, the cart, orders and policy. Never invent one.
Answer policy and brewing questions from search_help.
Before place_order, call view_cart and pass its totalCents. Only order, cancel or refund when the shopper asks.
Keep answers short.`;

const APPROVAL: ApprovalPolicy = {
  mode: 'ask',
  rules: [
    // Changing the cart costs nothing and is undone in one click, so it needs no card.
    { tool: 'set_cart_item', effect: 'allow' },
    { tool: 'apply_coupon', effect: 'allow' },
    // Money always asks, whatever mode the page is in.
    { tool: 'place_order', effect: 'ask' },
    { tool: 'request_refund', effect: 'ask' },
    { tool: 'cancel_order', effect: 'ask' },
  ],
};

const LABELS = {
  search_products: 'Searching the coffees', search_help: 'Reading the help articles', view_cart: 'Checking your cart',
  set_cart_item: 'Updating your cart', apply_coupon: 'Applying the code', place_order: 'Placing the order',
  list_orders: 'Looking up your orders', cancel_order: 'Cancelling the order', request_refund: 'Refunding the order',
};

export function Storefront() {
  const { store, error, refresh, setQuantity } = useStore();
  const [activity, setActivity] = useState<Activity[]>([]);
  const tools = useMemo(() => observedTools('/api/mcp', (call) => {
    setActivity((calls) => [call, ...calls].slice(0, 12));
    void refresh();
  }), [refresh]);

  const quantityOf = (productId: string) => store?.cart.lines.find((line) => line.productId === productId)?.quantity ?? 0;
  const add = useCallback((productId: string) => {
    const held = store?.cart.lines.find((line) => line.productId === productId)?.quantity ?? 0;
    void setQuantity(productId, held + 1);
  }, [store, setQuantity]);

  return (
    <main className="layout">
      <section className="shop">
        <h1>Coffee, with a counter that answers</h1>
        <p className="lede">
          The assistant runs on <em>your</em> AI account. It can fill your cart, and it cannot spend a cent without
          your approval.
        </p>
        {error ? <p role="alert" className="warn">{error}</p> : null}
        <div className="grid">
          {PRODUCTS.map((product) => (
            <article key={product.id} className="product">
              <Bag color={product.color} label={product.name} />
              <h2>{product.name}</h2>
              <p>{product.origin} · {product.roast}</p>
              <p className="notes">{product.notes.join(', ')}</p>
              <div className="buy">
                <strong>{money(product.priceCents)}</strong>
                <button type="button" disabled={product.stock === 0} onClick={() => add(product.id)}>
                  {product.stock === 0 ? 'Sold out' : quantityOf(product.id) ? `In cart: ${quantityOf(product.id)}` : 'Add'}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <aside className="side">
        <AiChatInline
          className="chat"
          title="Ask the counter"
          intro="What are you brewing today?"
          system={SYSTEM}
          tools={tools}
          toolLabels={LABELS}
          approval={APPROVAL}
          approvalDetails={(call) => approvalSummary(call, store)}
          renderToolResults={(turn) => toolCards(turn, add)}
          suggestions={['A fruity coffee for pour over under $22', 'Add two bags of House Espresso and check out',
            'Where is my order?']}
        />

        <section className="panel" data-testid="cart">
          <h2>Cart</h2>
          {store?.cart.lines.length ? (
            <>
              {store.cart.lines.map((line) => (
                <div key={line.productId} className="row">
                  <span>{line.quantity} × {line.name}</span>
                  <button type="button" className="ghost" onClick={() => void setQuantity(line.productId, 0)}>
                    Remove
                  </button>
                </div>
              ))}
              <div className="row"><strong>Total</strong><strong>{store.cart.total}</strong></div>
            </>
          ) : <p>Empty.</p>}
        </section>

        <section className="panel" data-testid="orders">
          <h2>Orders</h2>
          {store?.orders.length ? store.orders.map((order) => (
            <div key={order.orderId} className="row">
              <span>#{order.orderId} · {order.total}</span>
              <span className={`status ${order.status}`}>{order.status}</span>
            </div>
          )) : <p>None yet.</p>}
        </section>

        <section className="panel" data-testid="activity">
          <h2>Tool calls on this page</h2>
          {activity.length ? activity.map((call) => (
            <div key={call.id} className="call">
              <code>{call.name}({call.args === '{}' ? '' : call.args})</code>
              <span className={call.ok ? 'ok' : 'warn'}>{call.ok ? 'ok' : 'refused'} · {call.ms} ms</span>
            </div>
          )) : <p>The assistant has not called a tool yet.</p>}
        </section>
      </aside>
    </main>
  );
}
