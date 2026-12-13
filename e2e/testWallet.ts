// A wallet that speaks the wallet protocol and plays a scripted model, so the browser tests drive the real SDK, the
// real MCP server and the real approval cards with no account and no cost. It exists only inside the tests.

import type { Page } from '@playwright/test';

export interface Step {
  text?: string;
  calls?: { name: string; arguments: Record<string, unknown> }[];
}

export async function installWallet(page: Page, script: Step[]): Promise<void> {
  await page.addInitScript((steps: Step[]) => {
    const link = { connected: true, providerName: 'Test model', model: 'scripted' };
    let next = 0;
    Object.assign(window, {
      aiwallet: {
        isAIWallet: true,
        onLink: () => () => {},
        async request(method: string, params: { messages: { role: string; content: unknown }[] }, onEvent: (e: unknown) => void) {
          if (method !== 'chat') {
            return link;
          }
          Object.assign(window, { lastMessages: params.messages });
          const step = steps[next++] ?? { text: 'The script has no more steps.' };
          onEvent({ kind: 'start', providerName: 'Test model', model: 'scripted' });
          if (step.text) {
            onEvent({ kind: 'text', delta: step.text });
          }
          const toolCalls = step.calls?.map((call, index) => ({ id: `call_${next}_${index}`, ...call }));
          return {
            message: { role: 'assistant', content: step.text ?? '', toolCalls },
            finishReason: toolCalls ? 'toolCalls' : 'stop',
            model: 'scripted',
          };
        },
      },
    });
  }, script);
}
