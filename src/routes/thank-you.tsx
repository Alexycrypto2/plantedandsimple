import { trackPurchaseConversion } from "@/lib/ad-events";
import { CREEM_PRODUCT_LINKS } from "@/lib/creem-links";
import { CookbookPrice } from "@/components/site/CookbookPrice";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import cookbookMockup from "@/assets/cookbook-mockup.jpg";
import kitCover from "@/assets/kit-page-1.jpg";
import prepSystemCover from "@/assets/prep-system-cover.jpg";
import { verifyCookbookPayment } from "@/lib/payments.functions";
import { verifyCreemPayment } from "@/lib/creem.functions";
import { getPaddleEnvironment } from "@/lib/paddle";
import { ReviewForm } from "@/components/ReviewForm";
import { BundleDownloads } from '@/components/site/BundleDownloads';
import type { PackageId } from '@/lib/bundle-offers';

function downloadUrl(transactionId: string, provider?: string): string {
  if (provider === "creem") return `/api/public/download/cookbook?session_id=${encodeURIComponent(transactionId)}&provider=creem`;
  const env = getPaddleEnvironment();
  return `/api/public/download/cookbook?session_id=${encodeURIComponent(
    transactionId,
  )}&env=${env}`;
}

export const Route = createFileRoute("/thank-you")({
  component: ThankYou,
  ssr: false,
  validateSearch: (
    search: Record<string, unknown>,
  ): { _ptxn?: string; demo?: "cookbook" | "prep" | "kit"; provider?: string; checkout_id?: string; order_id?: string } => ({
    _ptxn: typeof search._ptxn === "string" ? search._ptxn : undefined,
    provider: typeof search.provider === "string" ? search.provider : undefined,
    checkout_id: typeof search.checkout_id === "string" ? search.checkout_id : undefined,
    order_id: typeof search.order_id === "string" ? search.order_id : undefined,
    demo:
      search.demo === "cookbook" || search.demo === "prep" || search.demo === "kit"
        ? search.demo
        : undefined,
  }),
  head: () => ({
    meta: [
      { property: "og:title", content: "Your order & downloads — PlantedAndSimple" },
      { property: "og:description", content: "View your PlantedAndSimple order and purchased downloads." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Thank you — Download your cookbook · PlantedAndSimple" },
      {
        name: "description",
        content:
          "Thanks for your order! Download your copy of 30 High-Protein Plant-Based Meals.",
      },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "https://plantedandsimple.com/thank-you" }],
  }),
});

type State =
  | { status: "checking" }
  | {
      status: "paid";
      email: string | null;
      transactionId: string;
      product: "cookbook" | "prep" | "kit" | "bundle";
      products?: PackageId[];
    }
  | { status: "unpaid"; reason: string }
  | { status: "no_session" };

function ThankYou() {
  const { _ptxn: paddleTxn, demo, provider, checkout_id, order_id } = Route.useSearch();
  const transactionId = provider === "creem" ? (checkout_id ?? order_id) : paddleTxn;
  // Preview-only layout: download links still verify a real payment server-side.
  const [state, setState] = useState<State>(
    demo
      ? { status: "paid", email: null, transactionId: "demo_preview", product: demo }
      : transactionId
        ? { status: "checking" }
        : { status: "no_session" },
  );

  useEffect(() => {
    if (!transactionId || demo) return;
    let cancelled = false;
    (async () => {
      try {
        const res = provider === "creem"
          ? await verifyCreemPayment({ data: { checkoutId: transactionId } }).then((r) => ({
              paid: r.paid, email: r.email, reason: r.paid ? undefined : (r as any).reason,
              product: (!r.paid ? "cookbook" : r.products.length > 1 ? "bundle" : r.products[0]) as "cookbook" | "prep" | "kit" | "bundle",
              products: r.products,
            }))
          : await verifyCookbookPayment({
              data: { transactionId, environment: getPaddleEnvironment() },
            });
        if (cancelled) return;
        if (res.paid) {
          trackPurchaseConversion(transactionId, res.product);
          setState({
            status: "paid",
            email: res.email,
            transactionId,
            product: res.product,
            products: res.products,
          });
        } else {
          setState({ status: "unpaid", reason: res.reason });
        }
      } catch (err) {
        if (cancelled) return;
        setState({
          status: "unpaid",
          reason:
            err instanceof Error ? err.message : "Could not verify payment.",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [transactionId, demo, provider]);

  return (
    <div className="min-h-screen bg-cream font-sans text-charcoal">
      <nav className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
        <a
          href="/"
          className="font-display text-2xl font-bold italic text-forest"
        >
          Planted<span className="text-sage">&amp;</span>Simple
        </a>
      </nav>

      <main className="mx-auto max-w-2xl px-6 pt-8 pb-24">
        <div className="rounded-[2.5rem] bg-white p-8 text-center shadow-[var(--shadow-card)] ring-1 ring-forest/10 md:p-14">
          {state.status === "checking" && <CheckingView />}
          {state.status === "paid" && (
            <PaidView
              email={state.email}
              transactionId={state.transactionId}
              product={state.product}
              products={state.products ?? []}
              provider={provider}
            />
          )}
          {state.status === "unpaid" && <UnpaidView reason={state.reason} />}
          {state.status === "no_session" && <NoSessionView />}
        </div>
      </main>
    </div>
  );
}

function Spinner() {
  return (
    <div className="mx-auto grid size-14 place-items-center">
      <div className="size-10 animate-spin rounded-full border-4 border-sage/30 border-t-forest" />
    </div>
  );
}

function CheckingView() {
  return (
    <>
      <Spinner />
      <p className="mt-6 font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-sage">
        Verifying payment
      </p>
      <h1 className="mt-3 font-display text-3xl italic text-forest-deep sm:text-4xl">
        Confirming your order…
      </h1>
      <p className="mx-auto mt-4 max-w-md text-charcoal/70">
        This only takes a second. Please don't close the tab.
      </p>
    </>
  );
}

function PaidView({
  email,
  transactionId,
  product,
  products,
  provider,
}: {
  email: string | null;
  transactionId: string;
  product: "cookbook" | "prep" | "kit" | "bundle";
  products: PackageId[];
  provider?: string;
}) {
  if (product === 'bundle') return <BundleDownloads products={products} transactionId={transactionId} provider={provider} />;
  if (product === "prep") return <PrepPaidView email={email} />;
  if (product === "kit") return <KitPaidView email={email} transactionId={transactionId} provider={provider} />;
  return <CookbookPaidView email={email} transactionId={transactionId} provider={provider} />;
}

function CookbookPaidView({
  email,
  transactionId,
  provider,
}: {
  email: string | null;
  transactionId: string;
  provider?: string;
}) {
  const [showReview, setShowReview] = useState(false);
  return (
    <>
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-sage/20 text-forest">
        <svg
          viewBox="0 0 24 24"
          className="h-8 w-8 fill-none stroke-forest stroke-[2.5]"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12l5 5 9-11" />
        </svg>
      </div>
      <p className="mt-6 font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-sage">
        Payment confirmed
      </p>
      <h1 className="mt-3 font-display text-4xl italic text-forest-deep sm:text-5xl">
        Thank you for your purchase!
      </h1>
      <p className="mx-auto mt-4 max-w-md text-charcoal/70">
        Your cookbook is ready to download. Your copy of{" "}
        <strong className="text-charcoal">
          30 High-Protein Plant-Based Meals
        </strong>{" "}
        is waiting below.
        {email && (
          <>
            {" "}A receipt has been sent to{" "}
            <strong className="text-charcoal">{email}</strong>.
          </>
        )}
      </p>

      <img
        src={cookbookMockup}
        alt="Cookbook cover"
        width={800}
        height={1000}
        loading="lazy"
        className="mx-auto mt-10 w-48 rounded-2xl shadow-xl ring-1 ring-forest/10"
      />

      <a
        href={downloadUrl(transactionId, provider)}
        className="mt-10 inline-flex items-center justify-center gap-2 rounded-full bg-forest px-10 py-5 text-lg font-bold text-cream shadow-xl transition-all hover:-translate-y-0.5 hover:bg-forest-deep"
      >
        ⬇ Download PDF
      </a>
      <p className="mt-4 font-mono text-[11px] uppercase tracking-widest text-charcoal/50">
        Secure link · Save the file to your device
      </p>

      <div className="mt-10 rounded-2xl border border-sage/20 bg-cream/60 p-6 text-left">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
          Download instructions
        </p>
        <ol className="mt-3 space-y-2 text-sm text-charcoal/75">
          <li>1. Tap the green <strong>Download PDF</strong> button above.</li>
          <li>2. The file will save to your phone, tablet, or computer.</li>
          <li>3. Open it in any PDF reader — no app needed.</li>
          <li>4. Print any recipe you'd like to keep in the kitchen.</li>
        </ol>
      </div>

      <div className="mt-10 rounded-3xl bg-gradient-to-br from-sage/15 to-cream p-6 text-center ring-1 ring-forest/10 sm:p-8">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
          We'd love your feedback ⭐
        </p>
        <h3 className="mt-2 font-display text-2xl italic text-forest-deep">
          If you enjoyed this cookbook, please leave a quick review.
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-charcoal/70">
          Your feedback helps other customers and helps us improve future
          cookbooks.
        </p>
        {!showReview && (
          <button
            type="button"
            onClick={() => setShowReview(true)}
            className="mt-5 inline-flex items-center justify-center rounded-full bg-forest px-8 py-3 text-sm font-semibold text-cream shadow-sm transition hover:bg-forest-deep"
          >
            Leave a Review
          </button>
        )}
      </div>

      {showReview && (
        <div className="mt-6">
          <ReviewForm transactionId={transactionId} />
        </div>
      )}

      <div className="mt-10 rounded-3xl border border-forest/15 bg-cream-warm/70 p-6 text-center sm:p-8">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
          Planning upgrade
        </p>
        <h3 className="mt-2 font-display text-2xl italic text-forest-deep">
          One step almost every cookbook buyer adds
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-charcoal/70">
          The Plant-Based Meal Prep &amp; Kitchen System turns your cookbook
          into full weeks of meals — one plan, one grocery list, one calm prep
          session. Price:{" "}
          <strong className="text-charcoal">$27</strong>{" "}
        </p>
        <a
          href="/prep"
          className="mt-5 inline-flex items-center justify-center rounded-full bg-forest px-8 py-3 text-sm font-semibold text-cream shadow-sm transition hover:bg-forest-deep"
        >
          See the Meal Prep System
        </a>
      </div>

      <div className="mt-6 rounded-3xl border border-dashed border-forest/25 bg-white p-6 text-center sm:p-8">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
          Prefer pen &amp; paper?
        </p>
        <h3 className="mt-2 font-display text-2xl italic text-forest-deep">
          Get the 12-page printable Planning Kit for $4.99
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-charcoal/70">
          Weekly planner, aisle-sorted grocery list, pantry check and batch-prep sheets —
          made to sit next to your new cookbook.{" "}
        </p>
        <a
          href="/planning-kit"
          className="mt-5 inline-flex items-center justify-center rounded-full border border-forest px-8 py-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-cream"
        >
          See the Planning Kit
        </a>
      </div>

      <a
        href="/"
        className="mt-10 inline-block font-mono text-[11px] font-semibold uppercase tracking-widest text-charcoal/50 hover:text-forest"
      >
        ← Back to home
      </a>
    </>
  );
}

function PrepPaidView({ email }: { email: string | null }) {
  return (
    <>
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-sage/20 text-forest">
        <svg
          viewBox="0 0 24 24"
          className="h-8 w-8 fill-none stroke-forest stroke-[2.5]"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12l5 5 9-11" />
        </svg>
      </div>
      <p className="mt-6 font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-sage">
        Payment confirmed
      </p>
      <h1 className="mt-3 font-display text-4xl italic text-forest-deep sm:text-5xl">
        Your Meal Prep System is confirmed!
      </h1>
      <p className="mx-auto mt-4 max-w-md text-charcoal/70">
        Your purchase is confirmed and your access is being set up now. We'll
        email your personal access link
        {email && (
          <>
            {" "}
            to <strong className="text-charcoal">{email}</strong>
          </>
        )}{" "}
        the moment it's live. Keep this page — it's your receipt.
      </p>

      <img
        src={prepSystemCover}
        alt="Plant-Based Meal Prep & Kitchen System"
        width={800}
        height={1000}
        loading="lazy"
        className="mx-auto mt-10 w-48 rounded-2xl shadow-xl ring-1 ring-forest/10"
      />

      <div className="mt-10 rounded-2xl border border-sage/20 bg-cream/60 p-6 text-left">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
          What's waiting for you
        </p>
        <ul className="mt-3 space-y-2 text-sm text-charcoal/75">
          <li>• 7-day drag-and-drop planner with live protein &amp; calories</li>
          <li>• One grocery list, scaled by servings, grouped by aisle</li>
          <li>• Kitchen batch-cooking mode with timers &amp; storage notes</li>
          <li>• Pantry tracker + 4 ready-made weekly plans</li>
          <li>• 30 connected plant-based recipes</li>
        </ul>
      </div>

      <a
        href="/prep"
        className="mt-10 inline-flex items-center justify-center gap-2 rounded-full bg-forest px-10 py-5 text-lg font-bold text-cream shadow-xl transition-all hover:-translate-y-0.5 hover:bg-forest-deep"
      >
        Revisit the Meal Prep System →
      </a>
      <p className="mt-4 font-mono text-[11px] uppercase tracking-widest text-charcoal/50">
        Questions? Reply to your receipt email — support@plantedandsimple.com
      </p>

      <a
        href="/"
        className="mt-10 inline-block font-mono text-[11px] font-semibold uppercase tracking-widest text-charcoal/50 hover:text-forest"
      >
        ← Back to home
      </a>
    </>
  );
}

function UnpaidView({ reason }: { reason: string }) {
  return (
    <>
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-red-100 text-red-700">
        !
      </div>
      <p className="mt-6 font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-red-600">
        Payment not confirmed
      </p>
      <h1 className="mt-3 font-display text-3xl italic text-forest-deep sm:text-4xl">
        We couldn't verify your payment.
      </h1>
      <p className="mx-auto mt-4 max-w-md text-charcoal/70">{reason}</p>
      <div className="mt-8 flex flex-col items-center gap-3">
        <a
          href={CREEM_PRODUCT_LINKS["high-protein-cookbook"]}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-8 py-4 font-semibold text-cream shadow-lg transition hover:bg-forest-deep"
        >
          Try checkout again
        </a>
        <a
          href="/"
          className="font-mono text-[11px] font-semibold uppercase tracking-widest text-charcoal/50 hover:text-forest"
        >
          ← Back to home
        </a>
      </div>
    </>
  );
}

function NoSessionView() {
  return (
    <>
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-cream-warm text-forest">
        🔒
      </div>
      <p className="mt-6 font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-sage">
        Access restricted
      </p>
      <h1 className="mt-3 font-display text-3xl italic text-forest-deep sm:text-4xl">
        Purchase required
      </h1>
      <p className="mx-auto mt-4 max-w-md text-charcoal/70">
        The cookbook download is only available after purchase. Head back to
        the sales page to get your copy.
      </p>
      <a
        href="/"
        className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-forest px-8 py-4 font-semibold text-cream shadow-lg hover:bg-forest-deep"
      >
        Get the Cookbook — <CookbookPrice />
      </a>
    </>
  );
}

function KitPaidView({ email, transactionId, provider }: { email: string | null; transactionId: string; provider?: string }) {
  const href = provider === "creem" ? `/api/public/download/planning-kit?session_id=${encodeURIComponent(transactionId)}&provider=creem` : `/api/public/download/planning-kit?session_id=${encodeURIComponent(transactionId)}&env=${getPaddleEnvironment()}`;
  return (
    <>
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-sage">Payment confirmed</p>
      <h1 className="mt-3 font-display text-4xl italic text-forest-deep sm:text-5xl">Your Planning Kit is ready!</h1>
      <p className="mx-auto mt-4 max-w-md text-charcoal/70">
        Print it, fill it in, and plan a calmer week.
        {email && (<> A receipt has been sent to <strong className="text-charcoal">{email}</strong>.</>)}
      </p>
      <img src={kitCover} alt="Weekly Meal Planning Kit cover" width={600} height={776} loading="lazy" className="mx-auto mt-10 w-48 rounded-2xl shadow-xl ring-1 ring-forest/10" />
      <a href={href} className="mt-10 inline-flex items-center justify-center gap-2 rounded-full bg-forest px-10 py-5 text-lg font-bold text-cream shadow-xl transition-all hover:-translate-y-0.5 hover:bg-forest-deep">
        ⬇ Download Planning Kit
      </a>
      <p className="mt-4 font-mono text-[11px] uppercase tracking-widest text-charcoal/50">Secure link · Print as many copies as you like</p>
      <a href="/prep" className="mt-10 block text-sm font-semibold text-forest underline underline-offset-4">Want it done for you? See the interactive Meal Prep System →</a>
    </>
  );
}
