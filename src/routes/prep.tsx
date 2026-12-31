import { pageHead, withImage } from "@/lib/seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { SiteLayout } from "@/components/SiteLayout";
import { withCreemPreload, preloadCreemEmbedIdle, creemWarmHandlers } from "@/lib/creem-embed";
import prepSystemCover from "@/assets/prep-system-cover.jpg";
import { CalendarDays, Salad, ShoppingBasket, ChefHat, Archive, BookOpen, UtensilsCrossed, MonitorSmartphone, Wallet, Dumbbell, Sprout, Users, ShieldCheck, Check, ArrowRight } from "lucide-react";
import { phoneHome, phonePlanner, phoneRecipes, phoneGrocery, phonePrepDay, phoneProfile, pcHome, pcPlanner, pcRecipes, pcGrocery, pcPrepDay, pcProfile } from "@/assets/prep-mockup";


const PRICE_CENTS = 2700;
const COMPARE_CENTS = 5400;
const COVER_URL =
  "https://plantedandsimple.com/api/public/img/media/products/prep-system-cover.jpg";

function getStoredAffiliateRef(): string | null {
  if (typeof window === "undefined") return null;
  const fromUrl = new URLSearchParams(window.location.search).get("ref");
  if (fromUrl) {
    const code = fromUrl.trim().toUpperCase();
    window.localStorage.setItem("pas_affiliate_ref", code);
    return code;
  }
  return window.localStorage.getItem("pas_affiliate_ref");
}

export const Route = createFileRoute("/prep")({
  component: PrepSalesPage,
  head: () => withCreemPreload(withImage(pageHead("/prep", "Plant-Based Meal Prep System & Weekly Planner | PlantedAndSimple", "Plan seven days of plant-based meals, track protein and macros, organise groceries and batch cook with the interactive Meal Prep System. $27 one-time.", "product"), COVER_URL)),
});

const STEPS = [
  {
    number: "01",
    title: "Plan your week",
    body: "Drag meals into your 7-day calendar — breakfast, lunch, dinner, and snacks. Protein, calories, and macros update live as you plan, so you always know your week is balanced.",
  },
  {
    number: "02",
    title: "Get one grocery list",
    body: "Every planned recipe pulls into a single list, scaled to your servings and sorted by aisle. Shop once — not five times a week.",
  },
  {
    number: "03",
    title: "Cook one calm session",
    body: "Kitchen mode walks you through batch-cooking steps with timers and storage notes. One focused session, and the whole week is ready to eat.",
  },
];

const INSIDE = [
  { icon: CalendarDays, title: "7-day drag-and-drop planner", body: "Arrange meals around your real life — late meetings, gym days, leftovers." },
  { icon: Salad, title: "Live protein & macro totals", body: "See calories, protein, and macros for the full day and the whole week as you build it." },
  { icon: ShoppingBasket, title: "One-tap grocery list", body: "Scaled by servings, grouped by aisle, ready on your phone in the store." },
  { icon: ChefHat, title: "Kitchen batch-cooking mode", body: "Step-by-step prep flow with timers and storage notes for a calm Sunday session." },
  { icon: Archive, title: "Pantry tracker", body: "Track your staples so you never run out of the basics mid-week again." },
  { icon: BookOpen, title: "4 ready-made weekly plans", body: "Not in the mood to plan? Start from a proven week and tweak it in seconds." },
  { icon: UtensilsCrossed, title: "30 plant-based recipes", body: "High-protein recipes that connect straight into your planner and grocery list." },
  { icon: MonitorSmartphone, title: "Works on every device", body: "Phone, tablet, or computer — in the kitchen, the store, or on the couch." },
];

const MODES = [
  { icon: Wallet, title: "Budget Vegan", body: "Beans, lentils and chickpeas, one grocery list, the lowest-cost week. Shop once and use what you bought." },
  { icon: Dumbbell, title: "High-Protein Vegan", body: "Tofu, tempeh and edamame at the centre of the week, so filling dinners are planned, not guessed." },
  { icon: Sprout, title: "Beginner / Veganuary", body: "Simple, familiar ingredients for your first seven days. No strange products, no daily thinking." },
  { icon: Users, title: "Family Vegan", body: "Bigger portions and family-friendly dinners, with leftovers built in for lunch tomorrow." },
];

const FAQ = [
  {
    q: "Is this a subscription?",
    a: "No. One payment of $27 and the system is yours forever — no renewals, no monthly fees, no surprises.",
  },
  {
    q: "What do I need to use it?",
    a: "Any browser — phone, tablet, or computer. There is nothing to install, and your plan follows you across devices.",
  },
  {
    q: "Does it work with the cookbook?",
    a: "Yes — the 30 high-protein recipes from 30 High-Protein Plant-Based Meals connect directly into the planner, grocery list, and kitchen mode.",
  },
  {
    q: "I'm not a confident cook. Will this help?",
    a: "That's exactly who it's for. Ready-made weekly plans and batch-cooking mode with timers mean you follow simple steps — no guesswork, no chef skills required.",
  },
  {
    q: "What if I don't love it?",
    a: "You're covered by the same 60-day, no-questions-asked money-back guarantee as the cookbook. If it doesn't make your weeks calmer, we refund every cent.",
  },
];

function PriceTag({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <span className="font-display text-5xl font-bold text-forest-deep">$27</span>
      <span className="rounded-full bg-[#2A5F3A] px-3 py-1 text-xs font-semibold text-[#E9D8A6]">one-time · yours forever</span>
    </div>
  );
}



const PHONE_SCREENS = [
  { label: "Home", body: "Today's meals, your week and budget at a glance.", src: phoneHome },
  { label: "Planner", body: "Your whole week, planned in minutes.", src: phonePlanner },
  { label: "Recipes", body: "High-protein plant-based recipes, ready to plan.", src: phoneRecipes },
  { label: "Grocery", body: "One list, a budget estimate, and one-tap sharing.", src: phoneGrocery },
  { label: "Prep Day", body: "A calm timeline, freezer plan and leftovers handled.", src: phonePrepDay },
  { label: "Profile", body: "Your budget, preferences and progress in one place.", src: phoneProfile },
];
const PC_SCREENS = [
  { label: "Home", body: "Your week and budget, wide and clear on computer.", src: pcHome },
  { label: "Planner", body: "Seven days side by side, easy to arrange.", src: pcPlanner },
  { label: "Recipes", body: "Browse recipes in a big, beautiful grid.", src: pcRecipes },
  { label: "Grocery", body: "Categories side by side, ready to shop or share.", src: pcGrocery },
  { label: "Prep Day", body: "Timeline and freezer plan on one wide screen.", src: pcPrepDay },
  { label: "Profile", body: "Progress and settings, calm and organised.", src: pcProfile },
];

function MockupCarousel({ title, screens, wide }: { title: string; screens: typeof PHONE_SCREENS; wide?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const go = (i: number) => {
    const el = trackRef.current; if (!el) return;
    const child = el.children[Math.max(0, Math.min(screens.length - 1, i))] as HTMLElement | undefined;
    child?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };
  const onScroll = () => {
    const el = trackRef.current; if (!el) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let best = 0, bestDist = Infinity;
    Array.from(el.children).forEach((c, i) => { const h = c as HTMLElement; const d = Math.abs(h.offsetLeft + h.offsetWidth / 2 - center); if (d < bestDist) { bestDist = d; best = i; } });
    setActive(best);
  };
  return (
    <div className="mt-12">
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-display text-2xl italic text-forest-deep sm:text-3xl">{title}</h3>
        <div className="flex gap-2">
          <button type="button" aria-label={`Previous ${title} screen`} onClick={() => go(active - 1)} className="grid h-10 w-10 place-items-center rounded-full bg-white text-lg font-bold text-[#2A5F3A] shadow-sm ring-1 ring-forest/10 transition hover:bg-[#2A5F3A] hover:text-white">‹</button>
          <button type="button" aria-label={`Next ${title} screen`} onClick={() => go(active + 1)} className="grid h-10 w-10 place-items-center rounded-full bg-white text-lg font-bold text-[#2A5F3A] shadow-sm ring-1 ring-forest/10 transition hover:bg-[#2A5F3A] hover:text-white">›</button>
        </div>
      </div>
      <p className="mt-1 text-sm text-charcoal/60">Swipe to check every screen{wide ? " · tap a screen to zoom" : ""}.</p>
      <div ref={trackRef} onScroll={onScroll} className="-mx-6 mt-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {screens.map((screen) => (
          <figure key={screen.label} className={`shrink-0 snap-center ${wide ? "w-[86%] sm:w-[72%] lg:w-[62%]" : "w-[62%] max-w-[250px] sm:w-[36%] lg:w-[24%]"}`}>
            <button type="button" onClick={() => setZoom(screen.src)} aria-label={`Zoom ${title} ${screen.label} screen`} className={`block w-full cursor-zoom-in overflow-hidden rounded-[1.6rem] bg-white shadow-[0_24px_60px_rgba(42,95,58,.18)] ring-1 ring-forest/10 ${wide ? "aspect-[16/10]" : "aspect-[9/18.5]"}`}>
              <img src={screen.src} alt={`${title} ${screen.label} design preview`} loading="lazy" className="h-full w-full object-cover object-top" />
            </button>
            <figcaption className="mt-4 text-center">
              <span className="font-display text-xl italic text-forest-deep">{screen.label}</span>
              <span className="mt-1 block text-sm leading-relaxed text-charcoal/65">{screen.body}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-1 flex justify-center gap-2">
        {screens.map((screen, i) => (
          <button key={screen.label} type="button" aria-label={`Go to ${title} ${screen.label}`} onClick={() => go(i)} className={`h-2.5 rounded-full transition-all ${i === active ? "w-7 bg-[#2A5F3A]" : "w-2.5 bg-[#C9D4CA] hover:bg-sage"}`} />
        ))}
      </div>
      {zoom && (
        <div role="dialog" aria-modal="true" aria-label="Zoomed design preview" className="fixed inset-0 z-[70] grid place-items-center bg-black/85 p-4" onClick={() => setZoom(null)}>
          <img src={zoom} alt="Zoomed design preview" className="max-h-[92vh] w-auto max-w-full rounded-2xl shadow-2xl" />
          <button type="button" aria-label="Close zoom" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white text-xl font-bold text-[#173D26]">×</button>
        </div>
      )}
    </div>
  );
}

function PrepSalesPage() {
  const navigate = useNavigate();
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => { preloadCreemEmbedIdle(); }, []);
  useEffect(() => {
    const onScroll = () => setShowSticky(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onBuy = (cta: string) => {
    const ref = getStoredAffiliateRef();
    void trackEvent("checkout_start", {
      refSlug: "meal-prep-system",
      metadata: { cta, price: PRICE_CENTS },
    });
    void navigate({
      to: "/checkout",
      search: {
        price: "prep_system_onetime",
        slug: "meal-prep-system",
        ...(ref ? { ref } : {}),
      },
    });
  };

  const BuyButton = ({ label, cta, className = "", light = false }: { label: string; cta: string; className?: string; light?: boolean }) => (
    <button
      type="button"
      onClick={() => onBuy(cta)}
      {...creemWarmHandlers(["prep"], { ref: getStoredAffiliateRef() ?? undefined })}
      className={`inline-flex min-h-12 items-center justify-center rounded-full px-8 py-3 text-sm font-bold uppercase tracking-[0.16em] shadow-lg transition hover:-translate-y-0.5 ${light ? "bg-[#FAF6EE] text-[#173F2C] ring-1 ring-[#E9D8A6]/70 hover:bg-[#E9D8A6] hover:text-[#173F2C]" : "bg-forest text-cream hover:bg-forest-deep"} ${className}`}
    >
      {label}
    </button>
  );

  return (
    <SiteLayout>
      <main className="bg-[#FAF6EE]">
        {/* Hero — rich food photography, warm cream, gold accents, real app preview */}
        <section className="relative overflow-hidden px-6 pb-16 pt-14 sm:pb-24 sm:pt-20">
          {/* Appetizing vegan food photo background with warm cream wash for readability */}
          <img src={prepSystemCover} alt="" aria-hidden="true" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#FAF6EE] via-[#FAF6EE]/92 to-[#FAF6EE]/35" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#FAF6EE] via-transparent to-[#FAF6EE]/40" />
          {/* Gold leaf accents */}
          <div aria-hidden="true" className="pointer-events-none absolute -left-10 top-10 h-40 w-40 rounded-full border border-[#E9D8A6]/70" />
          <div aria-hidden="true" className="pointer-events-none absolute -left-4 top-16 h-40 w-40 rounded-full border border-[#B9975B]/35" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.05fr_.95fr]">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-[#B9975B]">The Meal Prep System — now open</p>
              <h1 className="mt-5 font-display text-5xl italic leading-[1.02] text-forest-deep sm:text-7xl">Your week of vegan dinners, <span className="text-[#2A5F3A]">already decided.</span></h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-charcoal/70 sm:text-lg">Pick a mode. The week and the grocery list build themselves. You just cook — with protein, calories and budget handled.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <BuyButton label="Start my week — $27 once" cta="hero" />
                <a href="#how" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-forest/25 px-6 py-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-cream">See how it works <ArrowRight className="h-4 w-4" /></a>
              </div>
              <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-charcoal/50">Pay once · Not $5 every month · 60-day guarantee</p>
              <dl className="mt-10 grid max-w-lg grid-cols-4 divide-x divide-forest/10 border-y border-forest/10 py-5 text-center">
                {[["4","Modes"],["7","Dinners / week"],["1","Grocery list"],["$27","Once"]].map(([v,l]) => (
                  <div key={l} className="px-2"><dt className="sr-only">{l}</dt><dd className="font-display text-2xl text-forest-deep sm:text-3xl">{v}</dd><dd className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-charcoal/50">{l}</dd></div>
                ))}
              </dl>
            </div>
            <figure className="relative mx-auto w-full max-w-[340px] sm:max-w-[380px]">
              {/* Arch food-photo frame behind phone */}
              <div aria-hidden="true" className="absolute inset-x-0 top-0 mx-auto aspect-[4/5] w-full overflow-hidden rounded-t-[999px] rounded-b-[2rem] shadow-[0_32px_80px_rgba(23,63,44,.30)] ring-1 ring-[#E9D8A6]/80">
                <img src={prepSystemCover} alt="" className="h-full w-full object-cover object-center" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#173F2C]/35 via-transparent to-transparent" />
              </div>
              <div className="relative mx-auto w-[72%] max-w-[280px] pt-16 sm:max-w-[300px]">
                <img src={phoneHome} alt="Meal Prep System app home design preview with glass week card" fetchPriority="high" className="relative aspect-[9/18.5] w-full rounded-[2rem] object-cover object-top shadow-[0_32px_80px_rgba(23,63,44,.35)] ring-1 ring-white/60" />
                <span className="absolute -left-8 top-28 hidden rounded-full bg-white/85 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#2A5F3A] shadow-lg ring-1 ring-[#E9D8A6] backdrop-blur sm:inline-block">7 dinners · planned</span>
                <span className="absolute -right-8 bottom-28 hidden rounded-full bg-[#173F2C]/90 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#E9D8A6] shadow-lg backdrop-blur sm:inline-block">1 grocery list</span>
              </div>
              <figcaption className="relative mt-4 text-center text-xs text-charcoal/60">Design preview. Your week, budget and dates will show your own plan.</figcaption>
            </figure>
          </div>
        </section>

        {/* Trust strip */}
        <section className="border-b border-forest/10 bg-[#F5EFE2] px-6 py-5">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-2 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-forest/80">
            <span>One-time payment</span>
            <span aria-hidden="true" className="hidden sm:inline text-sage">•</span>
            <span>Works on phone, tablet &amp; computer</span>
            <span aria-hidden="true" className="hidden sm:inline text-sage">•</span>
            <span>30 plant-based recipes included</span>
            <span aria-hidden="true" className="hidden sm:inline text-sage">•</span>
            <span>60-day money-back guarantee</span>
          </div>
        </section>


        {/* App preview — design preview screens, honestly labelled */}
        <section className="bg-[#FAF6EE] px-6 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <p className="text-center font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B9975B]">Inside the app</p>
            <h2 className="mt-3 text-center font-display text-4xl italic leading-tight text-forest-deep sm:text-5xl">Calm on your phone. Clear all week.</h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-charcoal/70">Your week, your grocery budget and shareable list, and your prep day with a freezer plan — in one premium, easy place.</p>
            <MockupCarousel title="On your phone" screens={PHONE_SCREENS} />
            <MockupCarousel title="On your computer" screens={PC_SCREENS} wide />
            <p className="mt-8 text-center text-xs text-charcoal/50">Design preview screens. Your meals, budget and dates will show your own week.</p>
          </div>
        </section>

        {/* Problem */}
        <section className="px-6 py-16 sm:py-24">
          <div className="mx-auto max-w-4xl text-center">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-sage">
              The real problem
            </p>
            <h2 className="mt-3 font-display text-4xl italic leading-tight text-forest-deep sm:text-5xl">
              The 6pm scramble ends today.
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-charcoal/70">
              You eat well most days — until the week gets busy. Then it's
              scramble mode: whatever is fastest, whatever is easiest, and the
              groceries you meant to buy quietly go bad in the fridge. It's
              not a discipline problem. It's a planning problem.
            </p>
            <p className="mx-auto mt-4 max-w-2xl text-base font-medium text-charcoal/85">
              The Meal Prep System fixes the planning — so eating well becomes
              the easiest option you have.
            </p>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="bg-[#F5EFE2] px-6 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <p className="text-center font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-sage">
              How it works
            </p>
            <h2 className="mt-3 text-center font-display text-4xl italic text-forest-deep sm:text-5xl">
              Three steps. One calm week.
            </h2>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.number} className="rounded-[1.75rem] border border-forest/10 bg-white p-7 shadow-[var(--shadow-soft)]">
                  <span className="font-mono text-xs font-semibold text-sage">{step.number}</span>
                  <h3 className="mt-3 font-display text-2xl italic text-forest-deep">{step.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-charcoal/70">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Feature scene: planner */}
        <section className="px-6 py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="overflow-hidden rounded-[1.75rem] border border-forest/10 shadow-[var(--shadow-card)]">
              <img
                src={pcPlanner}
                alt="Meal Prep System planner design preview on computer"
                loading="lazy"
                className="w-full object-cover"
              />
            </div>
            <div className="max-w-xl">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-sage">
                Feature 01 — The weekly planner
              </p>
              <h2 className="mt-3 font-display text-4xl italic leading-tight text-forest-deep sm:text-5xl">
                See your whole week in one glance.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-charcoal/70">
                Drop meals into any day and watch your protein, calories, and
                macros update instantly. Moving a dinner? The numbers follow.
                You'll never reach Friday wondering whether the week actually
                added up.
              </p>
              <ul className="mt-6 space-y-2 text-sm text-charcoal/75">
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Breakfast, lunch, dinner, and snacks — all seven days</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Live nutrition totals as you plan</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Swap any meal without breaking the week</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Feature scene: grocery */}
        <section className="bg-[#F5EFE2] px-6 py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="order-2 max-w-xl lg:order-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-sage">
                Feature 02 — The grocery engine
              </p>
              <h2 className="mt-3 font-display text-4xl italic leading-tight text-forest-deep sm:text-5xl">
                Shop once, not five times.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-charcoal/70">
                Your week becomes one list, scaled to your servings and sorted
                the way a store is actually laid out — produce together,
                pantry together, chilled together. One trip, no forgotten
                ingredients, no 6pm dashes.
              </p>
              <ul className="mt-6 space-y-2 text-sm text-charcoal/75">
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Every planned recipe merged into one list</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Quantities scaled to the people you feed</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Grouped by aisle so you never backtrack</li>
              </ul>
            </div>
            <div className="order-1 overflow-hidden rounded-[1.75rem] border border-forest/10 shadow-[var(--shadow-card)] lg:order-2">
              <img
                src={phoneGrocery}
                alt="Meal Prep System grocery list design preview on phone"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* What's inside */}
        <section className="px-6 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <p className="text-center font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-sage">
              What's inside
            </p>
            <h2 className="mt-3 text-center font-display text-4xl italic text-forest-deep sm:text-5xl">
              Everything you need for calmer weeks.
            </h2>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {INSIDE.map((item) => (
                <div key={item.title} className="rounded-2xl border border-forest/10 bg-white p-6 shadow-[var(--shadow-soft)]">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#2A5F3A] text-[#E9D8A6]"><item.icon className="h-5 w-5" aria-hidden="true" /></span>
                  <h3 className="mt-3 font-display text-lg italic text-forest-deep">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal/65">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Four vegan modes */}
        <section className="bg-[#FAF6EE] px-6 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <p className="text-center font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-sage">
              One system, four ways to plan
            </p>
            <h2 className="mt-3 text-center font-display text-4xl italic text-forest-deep sm:text-5xl">
              Pick the week that fits your life.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-charcoal/70">
              Vegan only, on purpose. Choose a starting week below, then swap
              any meal in the planner — your grocery list updates with you.
            </p>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MODES.map((mode) => (
                <div key={mode.title} className="rounded-2xl border border-forest/10 bg-white p-6 shadow-[var(--shadow-soft)]">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#2A5F3A] text-[#E9D8A6]"><mode.icon className="h-5 w-5" aria-hidden="true" /></span>
                  <h3 className="mt-3 font-display text-lg italic text-forest-deep">{mode.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal/65">{mode.body}</p>
                </div>
              ))}
            </div>
            <p className="mx-auto mt-10 max-w-2xl text-center text-base font-semibold leading-relaxed text-[#2A5F3A]">
              Pay once: $27. Not a $5/month subscription that keeps charging
              you every month for weekly planning and a grocery list.
            </p>
          </div>
        </section>

        {/* Cookbook bridge */}
        <section className="bg-[#F5EFE2] px-6 py-16 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-sage">
              Already own the cookbook?
            </p>
            <h2 className="mt-3 font-display text-3xl italic text-forest-deep sm:text-4xl">
              It plugs straight in.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-charcoal/70">
              The 30 recipes from{" "}
              <strong className="text-forest">30 High-Protein Plant-Based Meals</strong>{" "}
              connect directly into the planner, grocery list, and kitchen
              mode — your cookbook becomes complete weeks of food with one
              tap.
            </p>
          </div>
        </section>

        {/* Pricing */}
        <section className="px-6 py-16 sm:py-24">
          <div className="mx-auto max-w-5xl overflow-hidden rounded-[2rem] border border-forest/15 bg-white shadow-[var(--shadow-card)]">
            <div className="grid md:grid-cols-[0.9fr_1.1fr]">
              <div className="relative flex min-h-[420px] items-center justify-center overflow-hidden bg-[#F3EEDF] p-8 sm:p-10">
                <div aria-hidden="true" className="absolute inset-x-10 top-8 h-full rounded-t-[170px] bg-[#2A5F3A]/10" />
                <img
                  src={prepSystemCover}
                  alt="The Plant-Based Meal Prep & Kitchen System"
                  loading="lazy"
                  className="relative w-full max-w-[360px] rounded-2xl object-cover shadow-[0_28px_70px_rgba(23,63,44,.28)] ring-1 ring-forest/15"
                />
                <span className="absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#173F2C] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E9D8A6] shadow-lg">App + planner + grocery list</span>
              </div>
              <div className="p-8 sm:p-10">
                <h2 className="font-display text-3xl italic text-forest-deep sm:text-4xl">
                  Plant-Based Meal Prep &amp; Kitchen System
                </h2>
                <PriceTag className="mt-5" />
                <ul className="mt-6 space-y-2 text-sm text-charcoal/75">
                  <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />7-day planner with live protein &amp; macro totals</li>
                  <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Grocery list builder — scaled &amp; aisle-sorted</li>
                  <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Kitchen batch-cooking mode with timers</li>
                  <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Pantry tracker + 4 ready-made weekly plans</li>
                  <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />30 connected plant-based recipes</li>
                  <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5F3A]" />Works on phone, tablet &amp; computer</li>
                </ul>
                <BuyButton
                  label="Get instant access — $27"
                  cta="pricing_card"
                  className="mt-7 w-full"
                />
                <p className="mt-4 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-charcoal/50">
                  One-time payment · No subscription · Yours forever
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Guarantee */}
        <section className="bg-forest px-6 py-16 text-cream sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-cream/10 text-[#E9D8A6] ring-1 ring-[#E9D8A6]/40"><ShieldCheck className="h-7 w-7" aria-hidden="true" /></span>
            <h2 className="mt-4 font-display text-4xl italic sm:text-5xl">
              Try it for 60 days. Love it, or it's free.
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-cream/85">
              Plan a full week. Shop with the list. Run one batch session. If
              your weeks don't feel calmer and lighter, email us within 60
              days and we'll refund every cent — no questions, no forms, no
              hard feelings.
            </p>
            <BuyButton label="Start your 60 days — $27" cta="guarantee" light className="mt-8" />
            <p className="mt-5 text-sm text-cream/80">
              Already bought it?{" "}
              <a href="/auth?next=/prep-app" className="font-semibold underline">Sign in to open your Meal Prep System</a>
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="px-6 py-16 sm:py-24">
          <div className="mx-auto max-w-3xl">
            <p className="text-center font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-sage">
              A few helpful answers
            </p>
            <h2 className="mt-3 text-center font-display text-4xl italic text-forest-deep sm:text-5xl">
              Before you plan
            </h2>
            <div className="mt-8 divide-y divide-forest/15 border-y border-forest/15">
              {FAQ.map((faq) => (
                <details key={faq.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-base font-semibold text-forest-deep marker:content-none">
                    {faq.q}
                    <span aria-hidden="true" className="text-xl font-normal text-sage transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 max-w-2xl pr-8 text-sm leading-relaxed text-charcoal/70">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-[#F5EFE2] px-6 py-16 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-4xl italic leading-tight text-forest-deep sm:text-5xl">
              Next Sunday can feel completely different.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-charcoal/70">
              One plan. One list. One calm session. Your weeks of good food,
              handled.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <BuyButton label="Get instant access — $27" cta="final" />
              <Link
                to="/shop/$slug"
                params={{ slug: "high-protein-cookbook" }}
                className="inline-flex min-h-12 items-center justify-center border border-forest/30 px-6 py-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-cream"
              >
                Or shop the cookbook
              </Link>
            </div>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-charcoal/50">
            </p>
          </div>
        </section>
      </main>

      {/* Sticky buy bar */}
      {showSticky && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-forest/10 bg-cream/95 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate font-display text-base italic text-forest-deep">
                Meal Prep &amp; Kitchen System
              </p>
              <p className="text-xs text-charcoal/60">
                <span className="font-bold text-forest-deep">$27</span>{" "}
              </p>
            </div>
            <BuyButton label="Buy now" cta="sticky_bar" className="shrink-0 px-6 py-2.5" />
          </div>
        </div>
      )}
    </SiteLayout>
  );
}
