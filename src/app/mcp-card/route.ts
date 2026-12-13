import { SERVER_CARD_TYPE, serverCard } from '../../lib/discovery.ts';

export function GET(request: Request) {
  return new Response(JSON.stringify(serverCard(new URL(request.url).origin)), {
    headers: { 'content-type': SERVER_CARD_TYPE, 'access-control-allow-origin': '*' },
  });
}
