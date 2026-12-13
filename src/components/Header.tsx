'use client';

import Link from 'next/link';
import { ConnectButton, useAiConnect } from '@tensorpass/aiconnect-react';

export function Header() {
  const { state, openPicker } = useAiConnect();
  return (
    <header className="header">
      <Link href="/" className="brand">Counter Roasters</Link>
      <nav>
        <Link href="/">Store</Link>
        <Link href="/gift">Gift finder</Link>
        <a href="https://github.com/deepanshu1422/counter-aiconnect">Source</a>
      </nav>
      {state.status === 'connected'
        ? <button type="button" className="ghost" onClick={openPicker}>Your AI: {state.providerName}</button>
        : <ConnectButton />}
    </header>
  );
}
