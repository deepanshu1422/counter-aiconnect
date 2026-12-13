'use client';

// The Vercel AI SDK, unchanged, answered by the visitor's account through `aiconnect.fetch`.

import { useState } from 'react';
import type { FormEvent } from 'react';
import { createOpenAI } from '@ai-sdk/openai';
import { generateText, Output } from 'ai';
import { ConnectButton, useAiConnect } from '@tensorpass/aiconnect-react';
import { client } from '../../lib/client.ts';
import { giftPrompt, picksSchema, validPicks } from '../../lib/gift.ts';
import { money } from '../../lib/catalog.ts';
import { Bag } from '../../components/Bag.tsx';

const provider = createOpenAI({ apiKey: client.sdkOptions.apiKey, fetch: client.fetch });

export default function GiftPage() {
  const { state } = useAiConnect();
  const [about, setAbout] = useState('');
  const [budget, setBudget] = useState(20);
  const [picks, setPicks] = useState<ReturnType<typeof validPicks> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const find = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setPicks(null);
    try {
      const { output } = await generateText({
        model: provider.chat('visitor-model'),
        output: Output.object({ schema: picksSchema }),
        prompt: giftPrompt(about, budget),
        maxRetries: 0,
      });
      setPicks(validPicks(output.picks, budget));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The answer failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="narrow">
      <h1>Gift finder</h1>
      <p className="lede">Tell it about the person. Your own AI picks, and the store checks every pick.</p>
      {state.status !== 'connected' ? <ConnectButton /> : null}
      <form onSubmit={find} className="gift">
        <label>About them
          <textarea required maxLength={300} value={about} onChange={(event) => setAbout(event.target.value)}
            placeholder="Loves dark chocolate, makes moka pot coffee every morning" />
        </label>
        <label>Budget per bag, dollars
          <input type="number" min={10} max={100} value={budget}
            onChange={(event) => setBudget(Number(event.target.value))} />
        </label>
        <button type="submit" disabled={busy || state.status !== 'connected'}>{busy ? 'Picking…' : 'Find a gift'}</button>
      </form>
      {error ? <p role="alert" className="warn">{error}</p> : null}
      {picks ? (
        <div className="cards">
          {picks.length === 0 ? <p>Nothing fits. Try a higher budget.</p> : null}
          {picks.map(({ product, why }) => (
            <div key={product.id} className="card">
              <Bag color={product.color} label={product.name} />
              <strong>{product.name}</strong>
              <span>{money(product.priceCents)}</span>
              <p>{why}</p>
            </div>
          ))}
        </div>
      ) : null}
    </main>
  );
}
