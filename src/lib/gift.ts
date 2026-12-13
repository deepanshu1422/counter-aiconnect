// The gift finder asks the model for picks as JSON. The model's word is not trusted: a pick of a product that does
// not exist, is sold out or breaks the budget is dropped here.

import { z } from 'zod';
import { PRODUCTS, findProduct } from './catalog.ts';
import type { Product } from './catalog.ts';

export const picksSchema = z.object({
  picks: z.array(z.object({ productId: z.string(), why: z.string() })),
});

export type Picks = z.infer<typeof picksSchema>;

export function giftPrompt(about: string, budgetDollars: number): string {
  const rows = PRODUCTS.map((product) => JSON.stringify({
    id: product.id, name: product.name, roast: product.roast, brews: product.brews, notes: product.notes,
    priceDollars: product.priceCents / 100, inStock: product.stock > 0,
  }));
  return `Pick up to 3 coffees as a gift. Budget per bag: $${budgetDollars}. About the person: ${about}
Use only these coffees, by id:
${rows.join('\n')}`;
}

export function validPicks(picks: Picks['picks'], budgetDollars: number): { product: Product; why: string }[] {
  const seen = new Set<string>();
  return picks.flatMap(({ productId, why }) => {
    const product = findProduct(productId);
    if (!product || product.stock === 0 || product.priceCents > budgetDollars * 100 || seen.has(productId)) {
      return [];
    }
    seen.add(productId);
    return [{ product, why }];
  }).slice(0, 3);
}
