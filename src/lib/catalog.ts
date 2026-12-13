// The roaster's catalog. Prices are integer US cents, so no total ever picks up a floating point error.

export type Roast = 'light' | 'medium' | 'dark';
export type Brew = 'espresso' | 'filter' | 'french press' | 'cold brew' | 'moka pot';

export interface Product {
  id: string;
  name: string;
  origin: string;
  roast: Roast;
  brews: Brew[];
  notes: string[];
  priceCents: number;
  grams: number;
  stock: number;
  color: string;
}

export const PRODUCTS: readonly Product[] = [
  { id: 'attikan', name: 'Attikan Estate', origin: 'Karnataka, India', roast: 'medium',
    brews: ['filter', 'french press'], notes: ['cocoa', 'raisin', 'spice'], priceCents: 1450, grams: 250,
    stock: 18, color: '#8a4b2a' },
  { id: 'monsoon', name: 'Monsooned Malabar', origin: 'Kerala, India', roast: 'dark',
    brews: ['espresso', 'moka pot', 'french press'], notes: ['earthy', 'dark chocolate', 'low acid'],
    priceCents: 1300, grams: 250, stock: 24, color: '#3b2a20' },
  { id: 'yirga', name: 'Yirgacheffe Kochere', origin: 'Ethiopia', roast: 'light', brews: ['filter', 'cold brew'],
    notes: ['jasmine', 'lemon', 'peach', 'fruity'], priceCents: 1900, grams: 250, stock: 9, color: '#c98b3c' },
  { id: 'huila', name: 'Huila Sugarcane Decaf', origin: 'Colombia', roast: 'medium',
    brews: ['filter', 'espresso', 'french press'], notes: ['caramel', 'red apple', 'decaf', 'fruity'], priceCents: 1700,
    grams: 250, stock: 12, color: '#a5542f' },
  { id: 'sidamo', name: 'Sidamo Natural', origin: 'Ethiopia', roast: 'light', brews: ['filter', 'cold brew'],
    notes: ['blueberry', 'wine', 'floral', 'fruity'], priceCents: 2100, grams: 250, stock: 0, color: '#6d2f4a' },
  { id: 'house', name: 'House Espresso', origin: 'India and Brazil', roast: 'dark', brews: ['espresso', 'moka pot'],
    notes: ['hazelnut', 'molasses', 'heavy body'], priceCents: 1200, grams: 250, stock: 40, color: '#2e1d16' },
  { id: 'antigua', name: 'Antigua Pastores', origin: 'Guatemala', roast: 'medium',
    brews: ['filter', 'french press', 'cold brew'], notes: ['toffee', 'orange', 'almond'], priceCents: 1650,
    grams: 250, stock: 15, color: '#b06a2c' },
  { id: 'gesha', name: 'Gesha Reserve', origin: 'Panama', roast: 'light', brews: ['filter'],
    notes: ['bergamot', 'honey', 'jasmine'], priceCents: 4800, grams: 100, stock: 4, color: '#d8a657' },
];

export const findProduct = (id: string): Product | undefined => PRODUCTS.find((product) => product.id === id);

export const money = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

export interface ProductQuery {
  text?: string;
  roast?: Roast;
  brew?: Brew;
  maxPriceCents?: number;
}

export function searchProducts(query: ProductQuery): Product[] {
  const words = (query.text ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return PRODUCTS.filter((product) => {
    const haystack = [product.name, product.origin, product.roast, ...product.notes, ...product.brews]
      .join(' ').toLowerCase();
    return (!query.roast || product.roast === query.roast)
      && (!query.brew || product.brews.includes(query.brew))
      && (query.maxPriceCents === undefined || product.priceCents <= query.maxPriceCents)
      && words.every((word) => haystack.includes(word));
  });
}
