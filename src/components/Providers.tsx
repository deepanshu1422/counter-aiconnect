'use client';

import type { ReactNode } from 'react';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import { client } from '../lib/client.ts';

export function Providers({ children }: { children: ReactNode }) {
  return <AiConnectProvider client={client} locale="en">{children}</AiConnectProvider>;
}
