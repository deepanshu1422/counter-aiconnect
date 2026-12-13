import type { NextConfig } from 'next';
import { LOCAL_CONNECT_SOURCES } from '@tensorpass/aiconnect/local-connection';

const dev = process.env.NODE_ENV !== 'production';

// Only the addresses AI Connect calls from the browser, as its README lists them.
const connect = ["'self'", 'https://openrouter.ai', 'https://plan.tensorpass.app', ...LOCAL_CONNECT_SOURCES,
  ...(dev ? ['ws://localhost:*'] : [])];

const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  `connect-src ${connect.join(' ')}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const config: NextConfig = {
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'content-security-policy', value: policy },
      { key: 'x-content-type-options', value: 'nosniff' },
      { key: 'referrer-policy', value: 'strict-origin-when-cross-origin' },
    ],
  }],
};

export default config;
