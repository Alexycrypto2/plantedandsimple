import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarDays, ShoppingBasket, ChefHat, Heart, Check, Shuffle, Search, SlidersHorizontal, ArrowRight, Leaf, Clock3, Info } from "lucide-react";
import { toast } from "sonner";
import { useCurrentPlan, useFavorites, usePantry, useProfile, useSavePlan } from "@/prep-kit/lib/data";
import { MacroRing } from "@/prep-kit/components/MacroRing";
import { RecipePicker } from "@/prep-kit/components/RecipePicker";
import { RECIPE_BY_ID } from "@/prep-kit/data/content";
import { DAYS, DAY_LABEL, SLOTS, type Day, type PlanSlots, type Slot } from "@/prep-kit/data/types";
import { planRecipeCounts, buildGrocery, groceryCounts, pantryCoverageLabel, readCustomGrocery, plural } from "@/prep-kit/lib/grocery";
import { estimateGrocery, readBudget } from "@/prep-kit/lib/budget";
import { RecipeCard } from "@/prep-kit/components/RecipeCard";
import { PrepImage } from "@/prep-kit/components/PrepImage";
import { Empty } from "@/prep-kit/components/AppShell";
import { BadgeShelf } from "@/prep-kit/components/BadgeShelf";
import { buildPrepPlan } from "@/prep-kit/lib/prep";

export const Route = createFileRoute("/_authenticated/prep-app/")({
  head: () => ({ meta: [{ title: "Home — Planted & Simple" }, { name: "description", content: "Your week at a glance." }, { property: "og:title", content: "Home — Planted & Simple" }, { property: "og:description", content: "Your week at a glance." }] }),
  component: Dashboard,
});

const todayKey = (): Day => DAYS[(new Date().getDay() + 6) % 7]!;

/** ISO date (YYYY-MM-DD, local) of the given weekday in the current Mon–Sun week. */
function dateForDay(d: Day): string {
  const now = new Date();
  const diff = DAYS.indexOf(d) - (now.getDay() + 6) % 7;
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
const eatenKey = (d: Day) => `prep-eaten-${dateForDay(d)}`;

function useEatenWeek() {
  const [eaten, setEaten] = useState<Partial<Record<Day, string[]>>>({});
  useEffect(() => {
    const all: Partial<Record<Day, string[]>> = {};
    for (const d of DAYS) { try { all[d] = JSON.parse(localStorage.getItem(eatenKey(d)) ?? "[]"); } catch { all[d] = []; } }
    setEaten(all);
  }, []);
  const toggle = (d: Day, slot: string) => setEaten((cur) => {
    const list = cur[d] ?? [];
    const next = list.includes(slot) ? list.filter((s) => s !== slot) : [...list, slot];
    try { localStorage.setItem(eatenKey(d), JSON.stringify(next)); } catch { /* storage unavailable */ }
    return { ...cur, [d]: next };
  });
  return { eaten, toggle };
}

function isoDaysAgo(n: number): string {
  const now = new Date();
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
function loggedOn(iso: string): boolean {
  try { return (JSON.parse(localStorage.getItem(`prep-eaten-${iso}`) ?? "[]") as string[]).length > 0; } catch { return false; }
}
/** Consecutive days with at least one meal ticked, counting back from today (or yesterday if today not logged yet). */
function useStreak(dep: unknown) {
  const [state, setState] = useState({ count: 0, today: false });
  useEffect(() => {
    const today = loggedOn(isoDaysAgo(0));
    let n = 0;
    for (let i = today ? 0 : 1; i < 366 && loggedOn(isoDaysAgo(i)); i++) n++;
    setState({ count: n, today });
  }, [dep]);
  return state;
}

const fmtPrep = (mins: number) => (mins >= 60 ? `${(mins / 60).toFixed(1).replace(/\.0$/, "")} hrs` : `${mins} min`);
/** Budget helper may return a plain number or an object carrying the total. */
const asMoney = (v: unknown): number => {
  if (typeof v === "number") return v;
  const o = v as { total?: number; estimate?: number; amount?: number; budget?: number } | null;
  return Number(o?.total ?? o?.estimate ?? o?.amount ?? o?.budget ?? 0) || 0;
};

function Dashboard() {
  const navigate = useNavigate();
  const { eaten, toggle } = useEatenWeek();
  const streak = useStreak(eaten);
  const profile = useProfile();
  const plan = useCurrentPlan();
  const pantry = usePantry();
  const favs = useFavorites();
  const savePlan = useSavePlan();
  const [day, setDay] = useState<Day>(todayKey());
  const [swap, setSwap] = useState<Slot | null>(null);
  const [query, setQuery] = useState("");

  const slots = plan.data?.slots ?? {};
  const isToday = day === todayKey();
  const dayMeals = slots[day] ?? {};
  const dayEaten = eaten[day] ?? [];
  const counts = planRecipeCounts(slots);
  const meals = [...counts.values()].reduce((a, b) => a + b, 0);
  const grocery = plan.data ? buildGrocery(slots) : [];
  const pantryNames = (pantry.data ?? []).map((p) => p.name);
  const gCounts = groceryCounts(grocery, pantryNames, new Set(plan.data?.grocery_checked ?? []), readCustomGrocery());
  const estimate = asMoney(estimateGrocery(grocery, pantryNames));
  const budget = asMoney(readBudget()) || 85;
  const checked = gCounts.ticked;
  const protein = (k: Slot) => (dayMeals[k] ? RECIPE_BY_ID[dayMeals[k]!]?.nutrition.protein ?? 0 : 0);
  const plannedProtein = SLOTS.reduce((s, k) => s + protein(k), 0);
  const plannedKcal = SLOTS.reduce((s, k) => s + (dayMeals[k] ? RECIPE_BY_ID[dayMeals[k]!]?.nutrition.calories ?? 0 : 0), 0);
  const target = profile.data?.protein_target || 100;
  const eatenProtein = SLOTS.reduce((s, k) => s + (dayEaten.includes(k) ? protein(k) : 0), 0);
  const avoid = [...(profile.data?.allergies ?? []), ...(profile.data?.dislikes ?? [])];
  const prepPlan = plan.data ? buildPrepPlan(slots, Number(profile.data?.servings ?? 1) || 1) : null;
  const storageByTitle = new Map((prepPlan?.storage ?? []).map((x) => [x.recipe, x]));
  const prepTotal = prepPlan?.tasks.length ?? 0;
  const favList = [...(favs.data ?? [])].map((id) => RECIPE_BY_ID[id]).filter((r): r is NonNullable<typeof r> => !!r).slice(0, 3);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = profile.data?.display_name?.trim().split(/\s+/)[0];
  const heroEntry = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  const hero = heroEntry ? RECIPE_BY_ID[heroEntry[0]] : undefined;
  const upNext = (() => {
    const start = DAYS.indexOf(todayKey());
    for (let i = 0; i < 7; i++) {
      const d = DAYS[(start + i) % 7]!;
      for (const s of SLOTS) {
        const id = slots[d]?.[s];
        if (id && RECIPE_BY_ID[id] && !(i === 0 && (eaten[d] ?? []).includes(s)))
          return { day: d, slot: s, recipe: RECIPE_BY_ID[id]! };
      }
    }
    return null;
  })();

  const goalHit = isToday && plan.data && eatenProtein >= target && target > 0;
  useEffect(() => {
    if (!goalHit) return;
    const k = `prep-goal-${dateForDay(todayKey())}`;
    try { if (!localStorage.getItem(k)) { localStorage.setItem(k, "1"); toast.success("🎉 Daily protein goal reached!", { description: `${eatenProtein}g of ${target}g — brilliant work today.` }); } } catch { /* storage unavailable */ }
  }, [goalHit]);

  const doSwap = (slot: Slot, id: string | null) => {
    if (!plan.data) return;
    const next: PlanSlots = { ...slots, [day]: { ...(slots[day] ?? {}), [slot]: id } };
    savePlan.mutate({ id: plan.data.id, slots: next as never }, {
      onSuccess: () => toast.success(id ? "Meal swapped" : "Meal removed"),
      onError: () => toast.error("Couldn't save that change. Please try again."),
    });
  };

  if (profile.data && !profile.data.onboarded) return <Navigate to="/prep-app/onboarding" />;

  const glanceStats = [
    { icon: CalendarDays, value: `${meals}`, label: "meals planned", sub: "breakfast to snack" },
    { icon: Leaf, value: "100%", label: "vegan", sub: "every recipe" },
    { icon: Clock3, value: fmtPrep(prepPlan?.stats.totalMinutes ?? 0), label: "total prep", sub: "one prep day" },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting + search (mockup order) */}
      <div>
        <h1 className="font-display text-4xl leading-tight text-[#173D26]">{greeting}{firstName ? `, ${firstName}` : ""}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Ready to prep a week of nourishing plants?</p>
        <form
          className="mt-4 flex items-center gap-2"
          onSubmit={(e) => { e.preventDefault(); navigate({ to: "/prep-app/recipes", search: query.trim() ? { q: query.trim() } : {} }); }}
        >
          <label className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search recipes, ingredients…"
              className="h-11 w-full rounded-full border bg-white pl-10 pr-4 text-sm shadow-[0_4px_16px_rgba(42,95,58,.06)] outline-none focus:border-primary" />
          </label>
          <Link to="/prep-app/recipes" aria-label="Browse recipes with filters"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2A5F3A] text-white shadow-sm hover:bg-[#234f30]">
            <SlidersHorizontal className="h-5 w-5" />
          </Link>
        </form>
        <div className={`mt-3 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm ${streak.today ? "border-primary bg-primary text-primary-foreground" : "bg-card text-primary"}`}>
          <span aria-hidden>🔥</span>
          <span className="font-bold">{streak.count > 0 ? `${streak.count}-day streak` : "Start your streak"}</span>
          <span className="opacity-80">· {streak.count === 0 ? "Tick off today's meals to begin" : streak.today ? "Logged today, keep it going!" : "Log today to keep it alive"}</span>
        </div>
        {plan.data ? (() => {
          const today = todayKey();
          const tMeals = slots[today] ?? {};
          const tEaten = eaten[today] ?? [];
          const tProtein = SLOTS.reduce((a, k) => a + (tMeals[k] && tEaten.includes(k) ? RECIPE_BY_ID[tMeals[k]!]?.nutrition.protein ?? 0 : 0), 0);
          const isPrepDay = (profile.data?.prep_day ?? "Sunday").toLowerCase() === new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
          const left = gCounts.left;
          const banner = tProtein >= target
            ? { to: "/prep-app/planner" as const, icon: "🎉", text: "Daily protein goal reached! Great work today." }
            : isPrepDay
              ? { to: "/prep-app/kitchen" as const, icon: "👨‍🍳", text: "It's prep day. Batch cook your staples for the week." }
              : left > 0
                ? { to: "/prep-app/grocery" as const, icon: "🛒", text: `${plural(left, "grocery item")} left before your ${profile.data?.prep_day ?? "Sunday"} prep.` }
                : null;
          return banner ? (
            <Link to={banner.to} className="mt-3 flex items-center gap-3 rounded-2xl border border-gold/40 bg-secondary px-4 py-3 text-sm font-semibold text-primary hover:shadow-sm">
              <span aria-hidden className="text-lg">{banner.icon}</span><span className="flex-1">{banner.text}</span><span aria-hidden>→</span>
            </Link>
          ) : null;
        })() : null}
      </div>

      {!plan.isLoading && !plan.data ? (
        <Empty title="No plan for this week yet">
          <p>Start from a cookbook week or let us suggest one.</p>
          <Link to="/prep-app/planner" className="mt-4 inline-flex rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">Plan my week</Link>
        </Empty>
      ) : (
        <>
          {/* This Week hero + desktop stats side-by-side */}
          <div className="grid items-start gap-4 lg:grid-cols-[1.7fr_1fr]">
            {hero ? (
              <Link to="/prep-app/planner" className="group relative block overflow-hidden rounded-[1.5rem] shadow-sm">
                <PrepImage src={hero.image} alt={hero.title} className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-105 sm:h-60 lg:h-60" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#2A5F3A]">This Week</span>
                <span className="absolute bottom-4 left-4 right-16 text-white">
                  <span className="block font-display text-2xl leading-tight sm:text-3xl">{plan.data?.name || hero.title}</span>
                  <span className="mt-1 block text-sm text-white/90">{hero.title} · {heroEntry![1]}× this week · {hero.nutrition.protein}g protein</span>
                </span>
                <span className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-white text-[#2A5F3A]"><ArrowRight className="h-5 w-5" /></span>
              </Link>
            ) : (
              <Link to="/prep-app/planner" className="flex min-h-44 flex-col items-start justify-center rounded-[1.5rem] border border-dashed bg-card p-6">
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary">This Week</span>
                <span className="mt-3 font-display text-2xl text-[#173D26]">No meals planned yet</span>
                <span className="mt-1 text-sm text-muted-foreground">Add your first meal and your week will appear here.</span>
              </Link>
            )}
            <div className="hidden h-60 grid-cols-3 gap-3 lg:grid">
              {glanceStats.map(({ icon: Icon, value, label, sub }) => (
                <div key={label} className="flex flex-col items-start justify-center rounded-[1.25rem] border bg-card p-4">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-[#EAF2E4]"><Icon className="h-5 w-5 text-[#2A5F3A]" /></span>
                  <p className="mt-3 font-display text-3xl text-[#173D26]">{value}</p>
                  <p className="text-xs font-semibold text-[#173D26]">{label}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile: glance then budget · Desktop: budget + glance grid */}
          <div className="flex flex-col items-start gap-4 lg:grid lg:grid-cols-2">
            <section className="order-2 w-full rounded-[1.5rem] bg-[#2A5F3A] p-5 text-white shadow-[0_16px_40px_rgba(42,95,58,.25)] lg:order-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-white/90">Weekly Budget Estimate
                <span title="Rough US estimate for items not in your pantry. Your store price will differ."><Info className="h-4 w-4 text-white/70" /></span>
              </p>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-4xl">${estimate.toFixed(2)}<span className="text-base text-white/75"> / week</span></p>
                <p className="text-sm text-white/80">of ${budget.toFixed(2)} budget</p>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/25" role="progressbar" aria-valuenow={Math.round(estimate)} aria-valuemax={Math.round(budget)} aria-label="Budget estimate against weekly budget">
                <div className={`h-full rounded-full transition-all ${estimate > budget ? "bg-[#FFC83D]" : "bg-white"}`} style={{ width: `${Math.min(100, budget ? (estimate / budget) * 100 : 0)}%` }} />
              </div>
              {estimate > budget && <p className="mt-1.5 text-xs font-semibold text-[#FFC83D]">Over your ${budget.toFixed(0)} budget — the yellow bar is full.</p>}
              <div className="mt-3 flex items-end justify-between gap-3 text-sm">
                <p className="text-white/85">Groceries<br /><span className="font-semibold text-white">{plural(gCounts.left, "item")} left to buy{gCounts.inPantry ? ` · ${pantryCoverageLabel(gCounts.inPantry, gCounts.pantryStaples)}` : ""}</span></p>
                <p className="text-right text-white/85">{estimate <= budget
                  ? <><span className="font-semibold text-white">${(budget - estimate).toFixed(2)}</span> under budget</>
                  : <><span className="font-semibold text-white">${(estimate - budget).toFixed(2)}</span> over budget</>}</p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/20 pt-4 text-sm">
                <p className="text-white/85">Per meal<br /><span className="font-display text-xl font-bold text-white">{meals ? `$${(estimate / meals).toFixed(2)}` : "—"}</span></p>
                <p className="text-white/85">Budget per meal<br /><span className="font-display text-xl font-bold text-white">{meals ? `$${(budget / meals).toFixed(2)}` : "—"}</span></p>
              </div>
              <Link to="/prep-app/grocery" className="mt-4 block rounded-full bg-white py-2.5 text-center text-sm font-bold text-[#2A5F3A] hover:bg-white/90">View breakdown</Link>
            </section>

            <section className="order-1 w-full rounded-[1.5rem] border bg-card p-5 lg:order-2">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-[#173D26]">This Week at a Glance</h2>
                <Link to="/prep-app/planner" className="text-sm font-semibold text-[#2A5F3A]">View plan ›</Link>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 lg:hidden">
                {glanceStats.map(({ icon: Icon, value, label }) => (
                  <div key={label}>
                    <p className="flex items-center gap-1.5 font-display text-xl text-[#173D26]"><Icon className="h-4 w-4 text-[#2A5F3A]" />{value}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
              <ul className="mt-3 hidden divide-y lg:block">
                {DAYS.map((d) => {
                  const first = SLOTS.map((s) => slots[d]?.[s]).find((id) => id && RECIPE_BY_ID[id]);
                  const r = first ? RECIPE_BY_ID[first] : null;
                  const n = SLOTS.filter((s) => slots[d]?.[s]).length;
                  return (
                    <li key={d} className="flex items-center gap-3 py-2 text-sm">
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-bold ${d === todayKey() ? "bg-[#2A5F3A] text-white" : "bg-secondary text-primary"}`}>{d[0]!.toUpperCase()}</span>
                      <span className="w-10 shrink-0 font-semibold capitalize text-primary">{d}</span>
                      <span className="min-w-0 flex-1 truncate text-muted-foreground">{r ? r.title : "Nothing planned"}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{n} meal{n === 1 ? "" : "s"}{r ? ` · ${r.totalMinutes} min` : ""}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          {/* Continue Prep + Up Next (desktop) */}
          <div className="grid gap-4 lg:grid-cols-2">
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-semibold text-[#173D26]">Continue Prep</h2>
                <Link to="/prep-app/kitchen" className="text-sm font-semibold text-[#2A5F3A]">See all ›</Link>
              </div>
              <div className="flex items-center gap-3 rounded-[1.25rem] border bg-card p-3">
                {hero && <PrepImage src={hero.image} alt={hero.title} className="h-14 w-16 shrink-0 rounded-xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-primary">{profile.data?.prep_day ?? "Sunday"} Prep Day</p>
                  <p className="text-xs text-muted-foreground">{plural(prepPlan?.batches.length ?? 0, "recipe")} · {plan.data?.prep_done.length ?? 0} of {plural(prepTotal, "step")} done</p>
                </div>
                <Link to="/prep-app/kitchen" className="shrink-0 rounded-full bg-[#2A5F3A] px-4 py-2 text-sm font-bold text-white hover:bg-[#234f30]">Resume</Link>
              </div>
            </section>
            {upNext && (
              <section className="hidden lg:block">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-semibold text-[#173D26]">Up Next</h2>
                  <Link to="/prep-app/planner" className="text-sm font-semibold text-[#2A5F3A]">See all ›</Link>
                </div>
                <Link to="/prep-app/recipes/$id" params={{ id: upNext.recipe.id }} className="flex items-center gap-3 rounded-[1.25rem] border bg-card p-3 hover:shadow-sm">
                  <PrepImage src={upNext.recipe.image} alt={upNext.recipe.title} className="h-14 w-16 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{DAY_LABEL[upNext.day]} · {upNext.slot}</p>
                    <p className="truncate font-semibold text-primary">{upNext.recipe.title}</p>
                    <p className="text-xs text-muted-foreground">{upNext.recipe.totalMinutes} min · {upNext.recipe.nutrition.calories} kcal</p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-[#2A5F3A]" />
                </Link>
              </section>
            )}
          </div>

          <nav aria-label="Choose a day" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {DAYS.map((d) => {
              const planned = SLOTS.filter((k) => slots[d]?.[k]).length;
              const done = planned > 0 && SLOTS.every((k) => !slots[d]?.[k] || (eaten[d] ?? []).includes(k));
              const active = d === day;
              return (
                <button key={d} type="button" onClick={() => setDay(d)} aria-pressed={active}
                  className={`flex min-w-[3.25rem] flex-1 flex-col items-center rounded-xl border px-2 py-2 transition-colors ${active ? "border-primary bg-primary text-primary-foreground shadow-sm" : "bg-card text-primary hover:bg-muted"}`}>
                  <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">{d}</span>
                  <span className="font-display text-base font-extrabold">{Number(dateForDay(d).slice(8))}</span>
                  <span className={`mt-1 h-1.5 w-1.5 rounded-full ${done ? (active ? "bg-gold" : "bg-primary") : d === todayKey() && !active ? "bg-gold" : "bg-transparent"}`} />
                </button>
              );
            })}
          </nav>

          <section className={`rounded-2xl border bg-card p-5 transition-shadow ${goalHit ? "border-gold shadow-[0_0_0_3px_var(--gold)]" : ""}`}>
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-bold text-primary">{isToday ? "Today's meals" : `${DAY_LABEL[day]}'s meals`}</h2>
              <span className="text-xs font-semibold text-muted-foreground">{plannedProtein}g protein · {plannedKcal} kcal planned</span>
            </div>
            <div className="mt-4">
              <MacroRing value={eatenProtein} target={target} label="protein eaten" sub={plannedProtein < target ? `Plan is ${target - plannedProtein}g short — try a swap` : undefined} />
            </div>
            <div className="mt-5 grid gap-3">
              {SLOTS.map((s) => {
                const r = dayMeals[s] ? RECIPE_BY_ID[dayMeals[s]!] : null;
                const done = dayEaten.includes(s);
                return r ? (
                  <div key={s} className={`flex items-center gap-3 rounded-2xl border p-3 transition-colors ${done ? "border-primary/30 bg-secondary" : "bg-card"}`}>
                    <Link to="/prep-app/recipes/$id" params={{ id: r.id }} className="flex min-w-0 flex-1 items-center gap-3">
                      <PrepImage src={r.image} alt={r.title} className={`h-20 w-20 shrink-0 rounded-xl object-cover ${done ? "opacity-70" : ""}`} />
                      <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{s}</p><p className={`line-clamp-2 text-sm font-semibold text-primary ${done ? "line-through opacity-70" : ""}`}>{r.title}</p><p className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-semibold"><span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">{r.nutrition.protein}g protein</span><span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{r.nutrition.calories} kcal</span>{(() => { const st = storageByTitle.get(r.title); return st ? <span title={st.note ?? undefined} className="rounded-full bg-gold/15 px-2 py-0.5 text-primary">{st.where === "freezer" ? "❄️ Freeze · thaw night before" : `🌿 Eat ${st.eatBy.toLowerCase()}`}</span> : null; })()}</p></div>
                    </Link>
                    <button type="button" onClick={() => setSwap(s)} aria-label={`Swap ${s}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border bg-card text-muted-foreground hover:text-primary">
                      <Shuffle className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => toggle(day, s)} aria-pressed={done} aria-label={done ? `Unmark ${s} as eaten` : `Mark ${s} as eaten`} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border ${done ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground"}`}>
                      <Check className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button key={s} type="button" onClick={() => setSwap(s)} className="rounded-xl border border-dashed p-3 text-left text-sm text-muted-foreground hover:bg-muted"><span className="block text-[11px] font-bold uppercase tracking-wider">{s}</span>Add a meal</button>
                );
              })}
            </div>
          </section>

          <section className="grid gap-3 sm:grid-cols-3">
            <Stat to="/prep-app/planner" icon={CalendarDays} label="Meals planned" value={`${meals} / 28`} />
            <Stat to="/prep-app/grocery" icon={ShoppingBasket} label="Grocery items" value={`${checked} / ${gCounts.toBuy} ticked`}  />
            <Stat to="/prep-app/kitchen" icon={ChefHat} label="Prep day" value={profile.data?.prep_day ?? "Sunday"} />
          </section>
        </>
      )}

      {plan.data && <BadgeShelf refresh={eaten} input={{ plannedMeals: meals, prepComplete: prepTotal > 0 && plan.data.prep_done.length >= prepTotal, groceryComplete: gCounts.toBuy > 0 && checked >= gCounts.toBuy, favourites: favs.data?.size ?? 0 }} />}

      {swap && (
        <RecipePicker open onOpenChange={(o) => !o && setSwap(null)} slot={swap} currentId={dayMeals[swap]} avoid={avoid} onPick={(id) => doSwap(swap, id)} />
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-primary"><Heart className="h-4 w-4 text-gold" /> Your favourites</h2>
          <Link to="/prep-app/recipes" className="text-sm font-semibold text-primary">All recipes →</Link>
        </div>
        {favList.length ? (
          <div className="grid gap-4 sm:grid-cols-3">{favList.map((r) => <RecipeCard key={r.id} r={r} />)}
            {favList.length < 3 && (
              <Link to="/prep-app/recipes" className={`flex min-h-44 flex-col items-start justify-center rounded-[1.25rem] border border-dashed border-[#2A5F3A]/35 bg-[#EAF2E4]/60 p-5 hover:bg-[#EAF2E4] ${favList.length === 1 ? "sm:col-span-2" : ""}`}>
                <Heart className="h-6 w-6 text-[#2A5F3A]" />
                <span className="mt-2 font-display text-lg font-bold text-[#173D26]">Find more favourites</span>
                <span className="mt-1 text-sm text-[#41584A]">Tap the heart on any recipe and it will live here for quick access.</span>
                <span className="mt-3 rounded-full bg-[#2A5F3A] px-4 py-2 text-sm font-bold text-white">Browse recipes →</span>
              </Link>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Tap the heart on any recipe to keep it here.</p>
        )}
      </section>
    </div>
  );
}

function Stat({ to, icon: Icon, label, value }: { to: "/prep-app/planner" | "/prep-app/grocery" | "/prep-app/kitchen"; icon: typeof CalendarDays; label: string; value: string }) {
  return (
    <Link to={to} className="flex items-center gap-4 rounded-2xl border bg-card p-4 hover:shadow-sm">
      <span className="rounded-full bg-secondary p-3 text-primary"><Icon className="h-5 w-5" /></span>
      <div><p className="text-xs text-muted-foreground">{label}</p><p className="font-display font-bold text-primary">{value}</p></div>
    </Link>
  );
}
