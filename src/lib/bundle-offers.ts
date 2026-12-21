export type PackageId = 'cookbook' | 'prep' | 'kit';
export const PACKAGES: { id: PackageId; slug: string; title: string; priceId: string }[] = [
  { id: 'cookbook', slug: 'high-protein-cookbook', title: 'Premium High-Protein Cookbook', priceId: 'high_protein_cookbook_onetime' },
  { id: 'prep', slug: 'meal-prep-system', title: 'Meal Prep & Kitchen System', priceId: 'prep_system_onetime' },
  { id: 'kit', slug: 'planning-kit', title: 'Weekly Meal Planning Kit', priceId: 'planning_kit_onetime' },
];
export const BUNDLE_OFFERS = [
  { products: ['cookbook', 'prep'] as PackageId[], priceId: 'cookbook_prep_bundle_onetime', cents: 2799 },
  { products: ['cookbook', 'kit'] as PackageId[], priceId: 'cookbook_kit_bundle_onetime', cents: 1199 },
  { products: ['prep', 'kit'] as PackageId[], priceId: 'prep_kit_bundle_onetime', cents: 2699 },
  { products: ['cookbook', 'prep', 'kit'] as PackageId[], priceId: 'complete_bundle_onetime', cents: 3099 },
];
export const RECOVERY_PRICE = 'complete_bundle_recovery_onetime';
/**
 * Verified live Paddle price IDs for the three single-product offers.
 * Checkout can resolve these without a Paddle API key or catalog lookup.
 * Sandbox IDs differ, so this map is intentionally live-only.
 */
export const KNOWN_LIVE_PADDLE_PRICE_IDS: Record<string, string> = {
  high_protein_cookbook_onetime: 'pri_01kwfq9jw2badg9mr4ez8mh3j3',
  prep_system_onetime: 'pri_01macprkgxadmwff1bnzm2resb',
  planning_kit_onetime: 'pri_01macpsfjz97myvc2sd399t1tb',
};
export function knownLivePaddlePriceId(externalId: string, environment: 'live' | 'sandbox') {
  return environment === 'live' ? KNOWN_LIVE_PADDLE_PRICE_IDS[externalId] : undefined;
}
export function bundleOffer(selected: PackageId[]) {
  return BUNDLE_OFFERS.find(o => o.products.length === selected.length && o.products.every(p => selected.includes(p)));
}
export function packageTotal(selected: PackageId[], prices: Partial<Record<PackageId, number>>, recovery = false) {
  const subtotal = selected.reduce((sum, id) => sum + (prices[id] ?? 0), 0);
  const offer = bundleOffer(selected);
  const total = offer ? offer.cents - (recovery && selected.length === 3 ? 300 : 0) : subtotal;
  return { subtotal, total, savings: subtotal - total, priceId: offer ? (recovery && selected.length === 3 ? RECOVERY_PRICE : offer.priceId) : PACKAGES.find(p => p.id === selected[0])?.priceId };
}
export type PaddlePriceCandidate = {
  id?: string;
  status?: string;
  name?: string | null;
  description?: string | null;
  product_id?: string;
  updated_at?: string;
  import_meta?: { external_id?: string | null } | null;
  product?: { name?: string; description?: string | null; import_meta?: { external_id?: string | null } | null } | null;
  unit_price?: { amount?: string; currency_code?: string };
};

function activePrices(prices: PaddlePriceCandidate[] | undefined) {
  return (prices ?? []).filter(p => p.id && (!p.status || p.status === 'active'));
}
function newestFirst(prices: PaddlePriceCandidate[]) {
  return [...prices].sort((a, b) => String(b.updated_at ?? '').localeCompare(String(a.updated_at ?? '')));
}
function hasAmount(price: PaddlePriceCandidate, expectedCents: number) {
  return Number(price.unit_price?.amount) === expectedCents && price.unit_price?.currency_code === 'USD';
}
function candidateText(price: PaddlePriceCandidate) {
  return [price.name, price.description, price.product?.name, price.product?.description, price.import_meta?.external_id, price.product?.import_meta?.external_id]
    .filter(Boolean).join(' ').toLowerCase().replace(/[_-]+/g, ' ');
}

/** Paddle external_id lookup can return archived/older prices first; never blindly take data[0]. */
export function selectPaddlePrice(prices: PaddlePriceCandidate[] | undefined, expectedCents?: number, externalId?: string) {
  const active = activePrices(prices);
  const exactExternal = externalId
    ? active.filter(p => p.import_meta?.external_id === externalId || p.product?.import_meta?.external_id === externalId)
    : [];
  const pool = exactExternal.length ? exactExternal : active;
  if (expectedCents === undefined) return newestFirst(pool)[0];
  const matches = pool.filter(p => hasAmount(p, expectedCents));
  if (exactExternal.length) return newestFirst(matches)[0];
  // Amount alone is only safe when it identifies one active USD price.
  return matches.length === 1 ? matches[0] : undefined;
}

/**
 * Bundle fallback when external_id lookup is unavailable or stale: require the
 * exact USD amount, then use external ID/product wording to disambiguate.
 * Returns undefined rather than guessing between equally plausible prices.
 */
export function selectPaddleBundlePrice(
  prices: PaddlePriceCandidate[] | undefined,
  expectedCents: number,
  externalId: string,
  selected: PackageId[],
) {
  const matches = activePrices(prices).filter(p => hasAmount(p, expectedCents));
  if (matches.length <= 1) return matches[0];
  const keywords: Record<PackageId, string[]> = {
    cookbook: ['cookbook', 'high protein'],
    prep: ['prep', 'meal prep', 'kitchen system'],
    kit: ['planning kit', 'planner', 'kit'],
  };
  const scored = matches.map(price => {
    const text = candidateText(price);
    let score = 0;
    if (price.import_meta?.external_id === externalId || price.product?.import_meta?.external_id === externalId) score += 100;
    if (text.includes(externalId.toLowerCase().replace(/[_-]+/g, ' '))) score += 40;
    if (/\b(bundle|complete|combo)\b/.test(text)) score += 10;
    for (const id of selected) if (keywords[id].some(keyword => text.includes(keyword))) score += 5;
    return { price, score };
  }).sort((a, b) => b.score - a.score || String(b.price.updated_at ?? '').localeCompare(String(a.price.updated_at ?? '')));
  return scored[0].score > 0 && scored[0].score > scored[1].score ? scored[0].price : undefined;
}
