import { bundleOffer, PACKAGES, type PackageId } from './bundle-offers';

export type CreemOfferKey =
  | 'cookbook' | 'prep' | 'kit'
  | 'cookbook_prep' | 'cookbook_kit' | 'prep_kit' | 'complete' | 'complete_recovery';

export const CREEM_OFFERS: Record<CreemOfferKey, {
  products: PackageId[]; cents: number; envVar?: string; productId?: string; title: string;
}> = {
  cookbook: { products: ['cookbook'], cents: 999, productId: 'prod_7U7dEQnhcdpUFhYfPnylgg', title: '30 High-Protein Plant-Based Meals' },
  kit: { products: ['kit'], cents: 499, productId: 'prod_7LipmjAa0a0hxnE9DAlMCu', title: 'Weekly Meal Planning Kit' },
  prep: { products: ['prep'], cents: 2700, envVar: 'CREEM_PRODUCT_PREP', productId: 'prod_5sqxXp12MFZnDClEDJcUI1', title: 'Meal Prep & Kitchen System' },
  cookbook_prep: { products: ['cookbook', 'prep'], cents: 2799, envVar: 'CREEM_PRODUCT_COOKBOOK_PREP_BUNDLE', productId: 'prod_6HZKp2FQDLa4lmi0vbr8kQ', title: 'Cookbook + Meal Prep Bundle' },
  cookbook_kit: { products: ['cookbook', 'kit'], cents: 1199, envVar: 'CREEM_PRODUCT_COOKBOOK_KIT_BUNDLE', productId: 'prod_3RTT10LlLzr8D3GFVVlMS6', title: 'Cookbook + Planning Kit Bundle' },
  prep_kit: { products: ['prep', 'kit'], cents: 2699, envVar: 'CREEM_PRODUCT_PREP_KIT_BUNDLE', productId: 'prod_1tsOapPWjYGFV4HtRksHks', title: 'Meal Prep + Planning Kit Bundle' },
  complete: { products: ['cookbook', 'prep', 'kit'], cents: 3099, envVar: 'CREEM_PRODUCT_COMPLETE_BUNDLE', productId: 'prod_5O6cdSPAaFzSAzjsTphXIr', title: 'Complete PlantedAndSimple Bundle' },
  complete_recovery: { products: ['cookbook', 'prep', 'kit'], cents: 2799, envVar: 'CREEM_PRODUCT_COMPLETE_RECOVERY_BUNDLE', productId: 'prod_65YK1TZNazpAq9s99flOrw', title: 'Complete PlantedAndSimple Bundle' },
};

export function creemOfferKey(selected: PackageId[], recovery = false): CreemOfferKey | undefined {
  const sorted = [...selected].sort().join(',');
  if (recovery && sorted === 'cookbook,kit,prep') return 'complete_recovery';
  return (Object.keys(CREEM_OFFERS) as CreemOfferKey[]).find((key) => {
    const products = CREEM_OFFERS[key].products;
    return products.length === selected.length && products.every((p) => selected.includes(p));
  });
}

export function creemProductId(key: CreemOfferKey, env: Record<string, string | undefined>): string | undefined {
  const offer = CREEM_OFFERS[key];
  return (offer.envVar ? env[offer.envVar]?.trim() || undefined : undefined) ?? offer.productId;
}

export function productsForCreemProductId(productId: string | undefined, env: Record<string, string | undefined>): PackageId[] {
  if (!productId) return [];
  const key = (Object.keys(CREEM_OFFERS) as CreemOfferKey[]).find(
    (k) => creemProductId(k, env) === productId || CREEM_OFFERS[k].productId === productId,
  );
  return key ? [...CREEM_OFFERS[key].products] : [];
}

export function parsePackageIds(value: unknown): PackageId[] {
  const allowed = new Set(PACKAGES.map((p) => p.id));
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  return [...new Set(raw.map(String).filter((v): v is PackageId => allowed.has(v as PackageId)))];
}

export { bundleOffer };
