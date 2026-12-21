import type { PackageId } from './bundle-offers';
import { createCreemCheckoutSession } from './creem.functions';

/**
 * Client-side Creem checkout warming.
 *
 * The slow path used to be serial: checkout page load -> create session on
 * the server -> only then download embed.js -> mount iframe. This module
 * lets product pages preload the embed script (idle) and pre-create the
 * checkout session on buy intent (hover/focus/touch), so by the time the
 * buyer lands on /checkout both are already done and only the iframe mount
 * remains. Sessions are cached in memory + sessionStorage for 10 minutes;
 * an abandoned prefetched session is harmless (no payment is taken).
 */

export const CREEM_EMBED_SRC = 'https://www.creem.io/embed.js';

/** Head links for shop/product/checkout routes: warm DNS/TLS + script. */
export const CREEM_HEAD_LINKS = [
  { rel: 'preconnect', href: 'https://www.creem.io' },
  { rel: 'dns-prefetch', href: 'https://www.creem.io' },
  { rel: 'preload', href: CREEM_EMBED_SRC, as: 'script' },
] as const;

let embedPromise: Promise<void> | null = null;

export function loadCreemEmbed(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if ((window as any).Creem) return Promise.resolve();
  embedPromise ??= new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${CREEM_EMBED_SRC}"]`,
    );
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener(
      'error',
      () => {
        embedPromise = null;
        reject(new Error('Failed to load Creem embed'));
      },
      { once: true },
    );
    if (!existing) {
      script.src = CREEM_EMBED_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
  });
  return embedPromise;
}

/** Preload embed.js during idle time so it never competes with page paint. */
export function preloadCreemEmbedIdle(): void {
  if (typeof window === 'undefined') return;
  const run = () => void loadCreemEmbed().catch(() => {});
  const w = window as any;
  if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(run, { timeout: 2500 });
  else w.setTimeout(run, 800);
}

export type CreemSession = Awaited<ReturnType<typeof createCreemCheckoutSession>>;

const SESSION_TTL_MS = 10 * 60 * 1000;
const memoryCache = new Map<string, { at: number; promise: Promise<CreemSession> }>();

export function creemSessionKey(products: PackageId[], recovery = false, ref?: string): string {
  return `${[...products].sort().join('+')}|${recovery ? 'recovery' : 'standard'}|${ref ?? ''}`;
}

function readStoredSession(key: string): CreemSession | null {
  try {
    const raw = window.sessionStorage.getItem(`creem-session:${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; session: CreemSession };
    if (Date.now() - parsed.at > SESSION_TTL_MS) {
      window.sessionStorage.removeItem(`creem-session:${key}`);
      return null;
    }
    return parsed.session;
  } catch {
    return null;
  }
}

function storeSession(key: string, session: CreemSession): void {
  try {
    window.sessionStorage.setItem(
      `creem-session:${key}`,
      JSON.stringify({ at: Date.now(), session }),
    );
  } catch {
    /* storage unavailable — memory cache still applies */
  }
}

/**
 * Get a Creem checkout session, reusing a prefetched one when fresh.
 * Concurrent calls for the same selection share one server request.
 */
export function getCreemSession(
  products: PackageId[],
  opts: { recovery?: boolean; ref?: string } = {},
): Promise<CreemSession> {
  const key = creemSessionKey(products, opts.recovery, opts.ref);
  const cached = memoryCache.get(key);
  if (cached && Date.now() - cached.at <= SESSION_TTL_MS) return cached.promise;

  const stored = typeof window !== 'undefined' ? readStoredSession(key) : null;
  if (stored) {
    const promise = Promise.resolve(stored);
    memoryCache.set(key, { at: Date.now(), promise });
    return promise;
  }

  const promise = createCreemCheckoutSession({
    data: { products, recovery: opts.recovery, ref: opts.ref },
  }).then((session) => {
    // Only cache successful embedded sessions; a fallback result must be
    // retried next time in case configuration was fixed in between.
    if (session.mode === 'embedded') storeSession(key, session);
    else memoryCache.delete(key);
    return session;
  });
  promise.catch(() => memoryCache.delete(key));
  memoryCache.set(key, { at: Date.now(), promise });
  return promise;
}

/** Drop a cached session (e.g. after it was consumed by a completed mount
 *  that the buyer navigated away from, so a revisit gets a fresh one). */
export function forgetCreemSession(
  products: PackageId[],
  opts: { recovery?: boolean; ref?: string } = {},
): void {
  const key = creemSessionKey(products, opts.recovery, opts.ref);
  memoryCache.delete(key);
  try {
    window.sessionStorage.removeItem(`creem-session:${key}`);
  } catch {
    /* ignore */
  }
}

/**
 * Warm everything checkout needs for a selection: embed script + session,
 * in parallel. Call on buy-button intent (pointerenter/focus/touchstart).
 * Fire-and-forget; failures are swallowed because /checkout retries.
 */
export function warmCreemCheckout(
  products: PackageId[],
  opts: { recovery?: boolean; ref?: string } = {},
): void {
  if (typeof window === 'undefined' || !products.length) return;
  void loadCreemEmbed().catch(() => {});
  void getCreemSession(products, opts).catch(() => {});
}

/** Spread onto a buy button to warm checkout on intent. */
export function creemWarmHandlers(
  products: PackageId[],
  opts: { recovery?: boolean; ref?: string } = {},
) {
  const warm = () => warmCreemCheckout(products, opts);
  return { onPointerEnter: warm, onFocus: warm, onTouchStart: warm };
}

/** Merge Creem preload links into a pageHead()-style head object. */
export function withCreemPreload<T extends { links?: readonly object[] }>(head: T): T {
  return { ...head, links: [...(head.links ?? []), ...CREEM_HEAD_LINKS] };
}
