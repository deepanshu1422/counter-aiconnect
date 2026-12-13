export const SERVER_CARD_TYPE = 'application/mcp-server-card+json';
export const AI_CATALOG_TYPE = 'application/ai-catalog+json';

export const serverCard = (origin: string) => ({
  name: 'io.github.deepanshu1422/counter-roasters',
  title: 'Counter Roasters',
  description: 'Search specialty coffee, manage a cart and orders at Counter Roasters.',
  version: '1.0.0',
  remotes: [{ type: 'streamable-http', url: `${origin}/api/mcp` }],
});
