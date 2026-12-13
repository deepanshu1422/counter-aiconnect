// Wraps the MCP tool source so the page can show each call as it runs and redraw the cart after a change. The
// wrapper only watches: arguments and results pass through untouched.

import { McpToolSource, isToolError } from '@tensorpass/aiconnect';
import type { ToolCallOptions, ToolListOptions, ToolSource } from '@tensorpass/aiconnect';

export interface Activity {
  id: number;
  name: string;
  args: string;
  ms: number;
  ok: boolean;
}

export function observedTools(url: string, onCall: (activity: Activity) => void): ToolSource {
  // Made at the first call, in the browser: the constructor needs the page's address to read a relative `url`, and
  // a server render has none.
  let made: McpToolSource | undefined;
  const source = () => (made ??= new McpToolSource(url, 'counter-web'));
  let count = 0;
  return {
    listTools: (options?: ToolListOptions) => source().listTools(options),
    async callTool(name: string, args: Record<string, unknown>, options?: ToolCallOptions) {
      const started = performance.now();
      const report = (ok: boolean) => {
        count += 1;
        onCall({ id: count, name, args: JSON.stringify(args), ms: Math.round(performance.now() - started), ok });
      };
      try {
        const result = await source().callTool(name, args, options);
        report(!(typeof result === 'string' && isToolError(result)));
        return result;
      } catch (error) {
        report(false);
        throw error;
      }
    },
  };
}
