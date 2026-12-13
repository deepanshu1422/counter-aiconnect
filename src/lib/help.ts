// The store's help articles and a small BM25 ranking over them, so the visitor's model answers policy and
// brewing questions from the roaster's own words.

export interface Article {
  id: string;
  title: string;
  body: string;
}

export const ARTICLES: readonly Article[] = [
  { id: 'shipping', title: 'Shipping', body: 'Orders roast on the day they ship. Shipping costs $4.50 and is free '
    + 'from $35 after discounts. An order stays processing for a short while, then ships.' },
  { id: 'cancel', title: 'Cancelling an order', body: 'You can cancel an order while it is processing. A shipped '
    + 'order cannot be cancelled, but you can ask for a refund.' },
  { id: 'refunds', title: 'Refunds and returns', body: 'A shipped order can be refunded once. Tell us what went '
    + 'wrong. You keep the coffee.' },
  { id: 'filter', title: 'Brewing filter coffee', body: 'Pour over uses a 1 to 16 ratio, water at 93 degrees '
    + 'Celsius and a medium grind. A 20 gram dose takes about three minutes.' },
  { id: 'espresso', title: 'Brewing espresso', body: 'Start at 18 grams in and 36 grams out in 28 seconds. Grind '
    + 'finer if the shot runs fast and coarser if it chokes.' },
  { id: 'coldbrew', title: 'Cold brew', body: 'Coarse grind, 1 to 8 ratio, steep 16 hours in the fridge, then '
    + 'filter and dilute to taste.' },
  { id: 'storage', title: 'Storing beans', body: 'Keep beans sealed, dark and at room temperature, and use them '
    + 'within four weeks of the roast date.' },
  { id: 'coupons', title: 'Discount codes', body: 'First order code FIRSTBREW takes 10 percent off the coffee.' },
];

// Words that say nothing about the subject, which would otherwise rank an article by how chatty the question is.
const STOP_WORDS = new Set(('a an and are as at be by can do for from get how i if in is it me my of on or our the to '
  + 'we what when where with you your').split(' '));

const tokens = (text: string): string[] => (
  text.toLowerCase().match(/[a-z0-9]+/g)?.filter((word) => !STOP_WORDS.has(word))
    .map((word) => word.replace(/(ing|s)$/, '')) ?? []
);

export function searchHelp(query: string, limit = 3): Article[] {
  const documents = ARTICLES.map((article) => tokens(`${article.title} ${article.title} ${article.body}`));
  const average = documents.reduce((sum, words) => sum + words.length, 0) / documents.length;
  const scores = documents.map((words) => tokens(query).reduce((score, term) => {
    const frequency = words.filter((word) => word === term).length;
    const containing = documents.filter((other) => other.includes(term)).length;
    const rarity = Math.log(1 + (documents.length - containing + 0.5) / (containing + 0.5));
    return score + (rarity * frequency * 2.2) / (frequency + 1.2 * (0.25 + (0.75 * words.length) / average));
  }, 0));
  return ARTICLES.map((article, index) => ({ article, score: scores[index]! }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((hit) => hit.article);
}
