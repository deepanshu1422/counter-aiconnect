# Counter Roasters

A working coffee store whose assistant runs on **the visitor's own AI account**, built on TensorPass
[AI Connect](https://github.com/tensorpass/aiconnect). The shop holds no model key and pays nothing per answer.

**Live:** https://counter-aiconnect.vercel.app ·
**Walkthrough (2 min):** [video](https://github.com/deepanshu1422/counter-aiconnect/releases/download/v1.0.0/counter-roasters-walkthrough.mp4)

## Reported upstream while building it

| Issue | Outcome |
| --- | --- |
| [#429](https://github.com/tensorpass/aiconnect/issues/429) a server render throws on the README's `McpToolSource` line | Fixed in [#434](https://github.com/tensorpass/aiconnect/pull/434), released in 0.1.24 |
| [#430](https://github.com/tensorpass/aiconnect/issues/430) Stop leaves an approval card with a dead `decide()` | Fixed in [#435](https://github.com/tensorpass/aiconnect/pull/435), released in 0.1.24 |
| [#431](https://github.com/tensorpass/aiconnect/issues/431) a failed Allow anyway drops a kept exchange | Fixed in [#436](https://github.com/tensorpass/aiconnect/pull/436), released in 0.1.24 |
| [#432](https://github.com/tensorpass/aiconnect/issues/432) the `system` prompt is frozen at mount | By design; the maintainers clarified the docs |
| [#433](https://github.com/tensorpass/aiconnect/issues/433) discovery picks an endpoint that needs a key | Fixed by another contributor in [#461](https://github.com/tensorpass/aiconnect/pull/461) |

The store now runs on the published 0.1.27. The upgrade removed the packed SDK copy and the store's own workaround
for #429.

## What it shows

| AI Connect feature | Where |
| --- | --- |
| Chat module with tools, tool labels and custom result cards | store page |
| Tool approval: cart changes run, money waits for **Approve** | `src/components/Storefront.tsx` |
| Own MCP server, 2026-07-28 and 2025 revisions, stateless | `src/lib/mcp.ts` |
| Vercel AI SDK answered through `aiconnect.fetch` | `/gift` |
| Web account sign-in (OpenRouter) with a dedicated return page | `/aiconnect/callback` |
| MCP discovery: `<link rel="mcp">` and `/.well-known/ai-catalog.json` | `src/lib/discovery.ts` |
| Content Security Policy that includes `LOCAL_CONNECT_SOURCES` | `next.config.ts` |

## Design decisions

1. **The server never trusts the model.** Every argument goes through a strict zod schema. `place_order` takes the
   total the shopper was shown and refuses a different one. The gift finder drops picks that do not exist, are sold
   out or break the budget.
2. **Money needs a person.** `place_order`, `cancel_order` and `request_refund` carry `ask` rules, which hold in
   every approval mode.
3. **No database.** Cart and orders travel in an HMAC-signed, httpOnly cookie. An edited cookie reads as empty.
4. **Integer cents** everywhere.
5. **Browser origins are checked** on the MCP route, as the MCP specification asks.

This is a demo: no payment is taken, and order history lives only in your browser's cookie (8 orders).

## Run it

Node.js 24 or later.

```bash
npm install
npm run dev        # http://localhost:4710
npm test           # money rules and the MCP server, through the SDK's own MCP client
npm run build && npm run e2e   # approval flow in a real browser
```

The browser tests use a scripted wallet (`e2e/testWallet.ts`) that speaks the wallet protocol, so they cost nothing.
To chat for real, add [AI Wallet](https://tensorpass.app/wallet) or sign in with OpenRouter on the page.

Set `SESSION_SECRET` in production. `NEXT_PUBLIC_OPENROUTER_MODEL` changes the model of an OpenRouter sign-in.

Built by [Deepanshu Udhwani](https://github.com/deepanshu1422), working with Claude Code.
