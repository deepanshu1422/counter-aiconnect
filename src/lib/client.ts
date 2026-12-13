// The one AI Connect client of the site. The model is only used by a visitor who signs in to OpenRouter on the page;
// a wallet visitor picks their own.

'use client';

import { AiConnect } from '@tensorpass/aiconnect';

export const client = new AiConnect({
  openRouterModel: process.env.NEXT_PUBLIC_OPENROUTER_MODEL ?? 'meta/muse-ember-1.1:free',
  signInCallback: '/aiconnect/callback',
});
