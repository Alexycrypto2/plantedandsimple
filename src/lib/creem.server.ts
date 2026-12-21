import { CREEM_OFFERS, creemOfferKey, creemProductId, parsePackageIds, productsForCreemProductId, type CreemOfferKey } from './creem-offers';
import type { PackageId } from './bundle-offers';

const API = 'https://api.creem.io/v1';
export const CREEM_SUCCESS_ORIGIN = 'https://plantedandsimple.com';

export function creemConfigured() { return Boolean(process.env.CREEM_API_KEY?.trim()); }

async function creemFetch(path: string, init: RequestInit = {}) {
  const key = process.env.CREEM_API_KEY?.trim();
  if (!key) throw new Error('CREEM_API_KEY is not configured');
  return fetch(`${API}${path}`, {
    ...init,
    headers: { 'x-api-key': key, 'Content-Type': 'application/json', Accept: 'application/json', ...(init.headers ?? {}) },
  });
}

export type CreemCheckoutResult =
  | { mode: 'embedded'; checkoutUrl: string; requestId: string; offer: CreemOfferKey }
  | { mode: 'fallback'; reason: 'missing_api_key' | 'missing_product' | 'api_error'; offer?: CreemOfferKey; missingEnvVar?: string };

export async function createCreemCheckout(opts: {
  products: PackageId[]; recovery?: boolean; ref?: string; customerEmail?: string;
}): Promise<CreemCheckoutResult> {
  const offerKey = creemOfferKey(opts.products, opts.recovery);
  if (!offerKey) { console.error('[creem] checkout fallback: no offer for products', opts.products); return { mode: 'fallback', reason: 'missing_product' }; }
  if (!creemConfigured()) { console.error('[creem] checkout fallback: CREEM_API_KEY missing in runtime env'); return { mode: 'fallback', reason: 'missing_api_key', offer: offerKey }; }
  const productId = creemProductId(offerKey, process.env);
  if (!productId) { console.error('[creem] checkout fallback: no product id for offer', offerKey); return { mode: 'fallback', reason: 'missing_product', offer: offerKey, missingEnvVar: CREEM_OFFERS[offerKey].envVar }; }
  const requestId = `ps_${offerKey}_${crypto.randomUUID()}`;
  try {
    const res = await creemFetch('/checkouts', {
      method: 'POST',
      body: JSON.stringify({
        product_id: productId,
        request_id: requestId,
        success_url: `${CREEM_SUCCESS_ORIGIN}/thank-you?provider=creem`,
        ...(opts.customerEmail ? { customer: { email: opts.customerEmail } } : {}),
        metadata: {
          products: opts.products.join(','),
          offer: offerKey,
          ...(opts.ref ? { ref: opts.ref } : {}),
        },
      }),
    });
    const body: any = await res.json().catch(() => ({}));
    const checkoutUrl = body?.checkout_url ?? body?.checkoutUrl ?? body?.url;
    if (!res.ok || !checkoutUrl) {
      console.error('[creem] checkout create failed', res.status, body?.trace_id ?? body?.error ?? '');
      return { mode: 'fallback', reason: 'api_error', offer: offerKey };
    }
    return { mode: 'embedded', checkoutUrl, requestId, offer: offerKey };
  } catch (e) {
    console.error('[creem] checkout create error', e);
    return { mode: 'fallback', reason: 'api_error', offer: offerKey };
  }
}

export type CreemOrderInfo = {
  paid: boolean; email: string | null; products: PackageId[]; orderId: string | null; checkoutId: string | null;
};

export function creemOrderInfoFromCheckout(checkout: any): CreemOrderInfo {
  const order = checkout?.order ?? {};
  const productId = checkout?.product?.id ?? checkout?.product_id ?? order?.product;
  const metadataProducts = parsePackageIds(checkout?.metadata?.products);
  const products = metadataProducts.length ? metadataProducts : productsForCreemProductId(productId, process.env);
  const paid = checkout?.status === 'completed' || order?.status === 'paid';
  return {
    paid,
    email: checkout?.customer?.email ?? null,
    products,
    orderId: order?.id ?? null,
    checkoutId: checkout?.id ?? null,
  };
}

/** Verify by checkout id (ch_...) or order id via checkout lookup when possible. */
export async function verifyCreemCheckout(id: string): Promise<CreemOrderInfo> {
  const empty: CreemOrderInfo = { paid: false, email: null, products: [], orderId: null, checkoutId: null };
  if (!creemConfigured() || !/^[a-zA-Z0-9_]+$/.test(id)) return empty;
  try {
    const res = await creemFetch(`/checkouts/${encodeURIComponent(id)}`);
    if (!res.ok) return empty;
    return creemOrderInfoFromCheckout(await res.json());
  } catch { return empty; }
}

function timingSafeEqualHex(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyCreemSignature(rawBody: string, signature: string | null): Promise<boolean> {
  const secret = process.env.CREEM_WEBHOOK_SECRET?.trim();
  if (!secret || !signature) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expected = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return timingSafeEqualHex(expected, signature.trim().toLowerCase());
}
