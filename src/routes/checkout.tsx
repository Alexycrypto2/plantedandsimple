import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { initializePaddle, getPaddlePriceId, getPaddleEnvironment, redirectOnPaddleComplete } from "@/lib/paddle";
import { trackEvent } from "@/lib/analytics";
import { queryOptions, useQuery } from '@tanstack/react-query';
import { listPublishedProducts } from '@/lib/products.functions';
import { preparePackageCheckout } from '@/lib/payments.functions';
import { PACKAGES, type PackageId } from '@/lib/bundle-offers';
import { CheckoutOrder } from '@/components/site/CheckoutOrder';
import { loadCreemEmbed, getCreemSession, forgetCreemSession, warmCreemCheckout, CREEM_HEAD_LINKS } from '@/lib/creem-embed';
import { Button } from '@/components/ui/button';
import { LockKeyhole } from 'lucide-react';

const checkoutCatalog = queryOptions({ queryKey: ['checkout-catalog'], queryFn: () => listPublishedProducts({ data: {} }), staleTime: 5 * 60 * 1000 });

type Search = { price?: string; slug?: string; ref?: string };

export const Route = createFileRoute("/checkout")({
  // Catalog only refines displayed prices; it loads after the payment box
  // is ready so it never competes with session creation on slow phones.
  validateSearch: (search: Record<string, unknown>): Search => ({
    price: typeof search.price === "string" ? search.price : undefined,
    slug: typeof search.slug === "string" ? search.slug : undefined,
    ref: typeof search.ref === "string" ? search.ref : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Secure checkout — PlantedAndSimple" },
      { name: "description", content: "Complete your PlantedAndSimple order on a secure checkout page. Instant download after payment." },
      { property: "og:title", content: "Secure checkout — PlantedAndSimple" },
      { property: "og:description", content: "Complete your PlantedAndSimple order on a secure checkout page." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
    links: [...CREEM_HEAD_LINKS],
  }),
  component: CheckoutPage,
});

type Phase = "loading" | "ready" | "error";

function CheckoutPage() {
  const { price, slug, ref } = Route.useSearch();
  const base = PACKAGES.find(p => p.priceId === price || p.slug === slug);
  const [selected, setSelected] = useState<PackageId[]>(base ? [base.id] : []);
  const [recovery, setRecovery] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const recoveryShown = useRef(false);
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("loading");
  const { data: catalog } = useQuery({ ...checkoutCatalog, enabled: phase === 'ready' });
  // Known live amounts render instantly; catalog values override when loaded.
  const prices: Partial<Record<PackageId, number>> = { cookbook: 999, prep: 2700, kit: 499 };
  for (const p of PACKAGES) { const row = catalog?.find(row => row.slug === p.slug); if (row) prices[p.id] = row.price_cents; }
  const [message, setMessage] = useState<string>("");
  const [attempt, setAttempt] = useState(0);
  const [updating, setUpdating] = useState(false);
  const everReady = useRef(false);
  const opened = useRef(false);

  // Do not warm extra sessions while the first payment box is opening:
  // parallel session creation competed with it on phones. The bundle is
  // warmed on intent (touch/hover) and again once the first box is ready.

  useEffect(() => {
    const leaving = (event: MouseEvent) => {
      if (event.clientY > 8 || event.relatedTarget || recoveryShown.current || !base) return;
      recoveryShown.current = true; setRecoveryOpen(true);
    };
    document.addEventListener('mouseout', leaving);
    return () => document.removeEventListener('mouseout', leaving);
  }, [base]);

  useEffect(() => {
    let cancelled = false;
    opened.current = false;
    // On bundle switches keep the current embed visible (small "updating"
    // note) instead of blanking back to the skeleton.
    if (everReady.current) setUpdating(true);
    else setPhase("loading");
    setMessage("");
    // No artificial toggle delay: warmed/cached sessions mount at once,
    // and the cancelled flag below drops stale mounts on rapid toggles.
    const delay = 0;
    const timer = window.setTimeout(() => { void run(); }, delay);

    async function run() {
      if (!price) {
        setPhase("error");
        setMessage("This product isn't ready for sale yet — its price hasn't been configured.");
        return;
      }
      // Creem embedded checkout first (buyer stays on our site, upsell/downsell
      // and bundles preserved). Paddle is only a fallback if Creem session
      // creation fails; the reason is logged so activation issues are visible.
      if (base && selected.length) {
        try {
          if (attempt > 0) forgetCreemSession(selected, { recovery, ref });
          // Session creation and embed-script download in parallel; either
          // may already be done via product-page warming / session cache.
          const [creem] = await Promise.all([
            getCreemSession(selected, { recovery, ref }),
            loadCreemEmbed().catch(() => {}),
          ]);
          if (creem.mode === 'embedded') {
            await loadCreemEmbed();
            if (cancelled || opened.current) return;
            opened.current = true;
            const mountEl = document.getElementById('creem-checkout');
            if (mountEl && (window as any).Creem?.mount) {
              (window as any).Creem.mount({
                checkoutUrl: creem.checkoutUrl,
                container: '#creem-checkout',
                theme: 'light',
                onReady: () => {
                  if (cancelled) return;
                  everReady.current = true;
                  setPhase('ready');
                  setUpdating(false);
                  // Idle-prefetch the likely next selections so bundle
                  // switching mounts instantly instead of waiting on the API.
                  const idle = (window as any).requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 600));
                  idle(() => {
                    // Warm only the likely upsell, not every selection:
                    // extra parallel sessions slow the box in use.
                    if (selected.length < 3) warmCreemCheckout(['cookbook', 'prep', 'kit'], { ref, recovery });
                  });
                },
                onComplete: (detail: any) => {
                  const id = detail?.checkoutId ?? '';
                  window.location.assign(`/thank-you?provider=creem${id ? `&checkout_id=${encodeURIComponent(id)}` : ''}`);
                },
              });
              void trackEvent("checkout_start", { refSlug: slug ?? null, metadata: { price, surface: "checkout_page_creem" } });
              return;
            }
            opened.current = false;
            console.warn('[checkout] Creem embed script/mount unavailable, falling back to Paddle');
          }
          console.warn('[checkout] Creem embedded unavailable, falling back to Paddle', creem);
        } catch (err) {
          console.warn('[checkout] Creem embedded error, falling back to Paddle', err);
        }
      } else {
        console.warn('[checkout] Creem embedded skipped: unknown product selection', { price, slug, selected });
      }
      try {
        await initializePaddle();
      } catch {
        if (cancelled) return;
        setPhase("error");
        setMessage("We couldn't load the secure payment window. Check your connection or disable any ad-blocker, then try again.");
        return;
      }

      let paddlePriceId: string;
      try {
        if (base && selected.length) {
          const quote = await preparePackageCheckout({ data: { products: selected, recovery, environment: getPaddleEnvironment() } });
          paddlePriceId = quote.priceId;
        } else paddlePriceId = await getPaddlePriceId(price);
      } catch (err) {
        if (cancelled) return;
        setPhase("error");
        setMessage(
          err instanceof Error && err.message
            ? err.message
            : "We couldn't load the price for this product. Please try again shortly.",
        );
        return;
      }
      if (cancelled || opened.current) return;
      opened.current = true;

      try {
        window.Paddle.Checkout.close();
        window.Paddle.Checkout.open({
          items: [{ priceId: paddlePriceId, quantity: 1 }],
          customData: {
            environment: getPaddleEnvironment(),
            ...(slug ? { productSlug: selected.length > 1 ? 'bundle' : slug } : {}),
            ...(ref ? { ref } : {}),
          },
          settings: {
            displayMode: "inline",
            frameTarget: "paddle-checkout-frame",  // Paddle matches on class name
            frameInitialHeight: 480,
            frameStyle: "width:100%; min-width:312px; background-color:transparent; border:none;",
            theme: "light",
            locale: "en",
            successUrl: `${window.location.origin}/thank-you`,
            allowLogout: false,
          },
          eventCallback: redirectOnPaddleComplete,
        });
        setPhase("ready");
        void trackEvent("checkout_start", { refSlug: slug ?? null, metadata: { price, surface: "checkout_page" } });
      } catch (err) {
        if (cancelled) return;
        console.error("[checkout] Paddle.Checkout.open failed", err);
        setPhase("error");
        setMessage("The payment window didn't open. Please try again, or contact support if it keeps happening.");
      }
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [price, slug, ref, attempt, selected, recovery]);

  return (
    <SiteLayout>
      <section className="mx-auto w-full max-w-xl px-4 py-6 sm:py-8">
        <h1 className="flex items-center gap-2 text-sm font-semibold text-forest-deep">
          <LockKeyhole className="size-4" /> Secure checkout
          <span className="font-normal text-charcoal/50">· instant delivery</span>
        </h1>

        {base && <CheckoutOrder selected={selected} prices={prices} onChange={setSelected} recovery={recovery} />}
        {recoveryOpen && <div role="dialog" aria-label="Complete bundle offer" className="mt-5 rounded-lg border border-border bg-muted p-5">
          <h2 className="font-display text-2xl text-foreground">Before you go</h2>
          <p className="mt-2 text-muted-foreground">Take an extra $3 off the complete bundle — all three packages for $27.99 before applicable tax.</p>
          <div className="mt-4 flex flex-wrap gap-3"><Button onClick={() => { setRecovery(true); setSelected(['cookbook', 'prep', 'kit']); setRecoveryOpen(false); }}>Apply $3 bundle offer</Button><Button variant="ghost" onClick={() => setRecoveryOpen(false)}>No thanks</Button></div>
        </div>}

        {phase === "error" ? (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6">
            <h2 className="font-display text-2xl italic text-red-900">Payment couldn't start</h2>
            <p className="mt-2 text-sm text-red-900/80">{message}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream hover:bg-forest-deep"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => navigate({ to: slug ? "/shop/$slug" : "/shop", params: slug ? { slug } : undefined })}
                className="rounded-full border border-forest/20 px-6 py-3 text-sm font-semibold text-forest hover:bg-forest/5"
              >
                Back to product
              </button>
              <Link
                to="/contact"
                className="rounded-full px-4 py-3 text-sm font-semibold text-charcoal/60 underline underline-offset-4 hover:text-forest"
              >
                Contact support
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="relative mx-auto w-full max-w-[560px] overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
              {phase === "loading" && (
                <div aria-live="polite" className="absolute inset-0 z-10 h-[820px] animate-pulse rounded-2xl border border-border bg-white p-6">
                  <p className="flex items-center gap-2 text-sm font-medium text-charcoal/70">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-forest/20 border-t-forest" />
                    Opening secure checkout…
                  </p>
                  <div className="mt-8 h-5 w-2/3 rounded bg-charcoal/10" />
                  <div className="mt-3 h-4 w-1/3 rounded bg-charcoal/10" />
                  <div className="mt-10 space-y-2"><div className="h-3 w-20 rounded bg-charcoal/10" /><div className="h-12 rounded-lg bg-charcoal/5" /></div>
                  <div className="mt-6 space-y-2"><div className="h-3 w-20 rounded bg-charcoal/10" /><div className="h-12 rounded-lg bg-charcoal/5" /></div>
                  <div className="mt-6 space-y-2"><div className="h-3 w-28 rounded bg-charcoal/10" /><div className="h-12 rounded-lg bg-charcoal/5" /></div>
                  <div className="mt-10 h-12 rounded-full bg-charcoal/15" />
                  <p className="mt-6 text-center text-xs text-charcoal/40">Payments are secure and encrypted</p>
                </div>
              )}
              {updating && phase === "ready" && (
                <p aria-live="polite" className="absolute right-3 top-3 z-10 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-charcoal/70 shadow">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-forest/20 border-t-forest" />
                  Updating total…
                </p>
              )}
              <div id="creem-checkout" className="h-[820px] w-full [&>iframe]:block [&>iframe]:!h-full [&>iframe]:!w-full" />
            </div>
            <div className="paddle-checkout-frame" />
          </div>
        )}

        <p className="mt-4 text-center text-xs text-charcoal/50">
          60-day money-back guarantee ·{" "}
          <Link to="/refund" className="underline underline-offset-2 hover:text-forest">Refund policy</Link>
        </p>
      </section>
    </SiteLayout>
  );
}

