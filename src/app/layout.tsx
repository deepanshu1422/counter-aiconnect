import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@tensorpass/aiconnect-react/styles.css';
import './globals.css';
import { Providers } from '../components/Providers.tsx';
import { Header } from '../components/Header.tsx';

export const metadata: Metadata = {
  title: 'Counter Roasters — a coffee store that runs on your own AI',
  description: 'A working store on AI Connect: MCP tools, tool approval and your own AI account. No AI bill for the shop.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="mcp" href="/mcp-card" />
      </head>
      <body>
        <Providers>
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  );
}
