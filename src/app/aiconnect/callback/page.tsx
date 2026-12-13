'use client';

// The return page of a web sign in: it hands the provider's answer to the page that opened it, and nothing else.

import { useEffect } from 'react';
import { finishSignIn } from '@tensorpass/aiconnect/callback';

export default function CallbackPage() {
  useEffect(() => {
    finishSignIn();
  }, []);
  return <main className="narrow"><p>Signing in. You can close this window.</p></main>;
}
