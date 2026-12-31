import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Plus, Sparkles, RefreshCw, BookOpen, Save, Printer, X, Leaf, Snowflake } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { RecipePicker } from "@/prep-kit/components/RecipePicker";
import { COOKBOOK_PLANS, RECIPE_BY_ID } from "@/prep-kit/data/content";
import { DAYS, DAY_LABEL, SLOTS, type Day, type PlanSlots, type Slot } from "@/prep-kit/data/types";
import { useCurrentPlan, usePantry, useProfile, useSavePlan } from "@/prep-kit/lib/data";
import { generateAiPlan } from "@/prep-kit/lib/ai.functions";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { FridgeSheet } from "@/prep-kit/components/FridgeSheet";
import { buildSmartWeek } from "@/prep-kit/lib/smart-week";
import { buildPrepPlan } from "@/prep-kit/lib/prep";
import { RECIPES } from "@/prep-kit/data/recipes";
import { PrepImage } from "@/prep-kit/components/PrepImage";
import { buildGrocery, groceryCounts, plural, readCustomGrocery } from "@/prep-kit/lib/grocery";

export const Route = createFileRoute("/_authenticated/prep-app/planner")({
  head: () => ({ meta: [{ title: "Weekly planner — Planted & Simple" }, { name: "description", content: "Plan breakfast, lunch, dinner and snacks for the week." }, { property: "og:title", content: "Weekly planner — Planted & Simple" }, { property: "og:description", content: "Plan your plant-based week." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Planner,
});

/** Date of the given weekday in the current Mon–Sun week. */
function dateForDay(d: Day): Date {
  const now = new Date();
  const diff = DAYS.indexOf(d) - (now.getDay() + 6) % 7;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
}
const fmtDay = (d: Day) => dateForDay(d).toLocaleDateString(undefined, { month: "short", day: "numeric" });


const PRESET_MODES = [
  { id: "budget", name: "Budget Vegan", blurb: "Beans, lentils, one grocery list", dinners: ["curried-lentil-stew","tuscan-white-bean-skillet","one-pot-lentil-bolognese","lemon-herb-lentil-meal-prep","mediterranean-chickpea-power-bowl","high-protein-burrito-bowls","buffalo-chickpea-wraps"] },
  { id: "high-protein", name: "High-Protein Vegan", blurb: "Tofu, tempeh and edamame focus", dinners: ["sticky-sesame-tofu-with-broccoli","seitan-steak-fajitas","spicy-peanut-tempeh-stir-fry","bbq-tempeh-sweet-potato-bowls","sheet-pan-tofu-veggies","crispy-tofu-banh-mi-bowl","edamame-soba-noodle-salad"] },
  { id: "beginner", name: "Beginner / Veganuary", blurb: "Simple first week, familiar food", dinners: ["high-protein-burrito-bowls","one-pot-lentil-bolognese","sticky-sesame-tofu-with-broccoli","buffalo-chickpea-wraps","tuscan-white-bean-skillet","mediterranean-quinoa-jars","curried-lentil-stew"] },
  { id: "family", name: "Family Vegan", blurb: "Big dinners, leftovers built in", dinners: ["one-pot-lentil-bolognese","seitan-steak-fajitas","sheet-pan-tofu-veggies","bbq-tempeh-sweet-potato-bowls","lentil-walnut-meatball-subs","high-protein-burrito-bowls","sticky-sesame-tofu-with-broccoli"] },
] as const;

function Planner() {
  const plan = useCurrentPlan();
  const save = useSavePlan();
  const profile = useProfile();
  const pantry = usePantry();
  const ai = useServerFn(generateAiPlan);
  const [picker, setPicker] = useState<{ day: Day; slot: Slot } | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiNote, setAiNote] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiReason, setAiReason] = useState<string | null>(null);
  const [selected, setSelected] = useState<Day>(DAYS[(new Date().getDay() + 6) % 7]!);
  const planning = useRef(false);
  const [proteinTarget, setProteinTarget] = useState(100);
  const savedTarget = profile.data?.protein_target;
  useEffect(() => { if (savedTarget) setProteinTarget(savedTarget); }, [savedTarget]);

  const slots: PlanSlots = plan.data?.slots ?? {};
  const avoid = [...(profile.data?.dislikes ?? []), ...(profile.data?.allergies ?? [])];

  async function write(next: PlanSlots, extra: { name?: string; source?: string; reset?: boolean } = {}) {
    try {
      await save.mutateAsync({
        id: extra.reset ? undefined : plan.data?.id,
        slots: next,
        is_current: true,
        ...(extra.name ? { name: extra.name } : {}),
        ...(extra.source ? { source: extra.source } : {}),
        ...(extra.reset ? { grocery_checked: [], prep_done: [] } : {}),
      });
      return true;
    } catch { toast.error("Couldn't save your plan."); return false; }
  }

  function setSlot(day: Day, slot: Slot, id: string | null) {
    write({ ...slots, [day]: { ...(slots[day] ?? {}), [slot]: id } });
  }

  async function runAi(preset?: string) {
    if (planning.current || save.isPending || profile.isLoading || pantry.isLoading) return;
    if (Object.values(slots).some((d) => Object.values(d ?? {}).some(Boolean)) && !window.confirm("Build a new week? Your current meals will be replaced; saved weeks stay available.")) return;
    planning.current = true;
    setAiBusy(true);
    try {
      const p = profile.data;
      const preferences = {
        goal: p?.goal ?? undefined, servings: p?.servings, dislikes: p?.dislikes ?? [], allergies: p?.allergies ?? [],
        proteinTarget, pantry: (pantry.data ?? []).map((x) => x.name), note: [preset, aiNote].filter(Boolean).join(". ") || undefined,
      };
      const res = preset === "smart" ? buildSmartWeek(RECIPES, preferences) : await ai({ data: preferences });
      if (!res || !("slots" in res) || !res.slots) { toast.error("Couldn't build a plan — try Cookbook weeks."); return; }
      if ("slots" in res && res.slots) {
        const saved = await write(res.slots as PlanSlots, { name: "Smart week", source: preset === "smart" ? "cookbook" : "ai", reset: true });
        if (!saved) return;
        setAiReason(res.reason ?? null);
        setAiOpen(false);
        toast.success("Your suggested week is ready");
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't build a plan — try Cookbook weeks."); } finally { planning.current = false; setAiBusy(false); }
  }


  async function loadMode(mode: (typeof PRESET_MODES)[number]) {
    if (Object.values(slots).some((d) => Object.values(d ?? {}).some(Boolean)) && !window.confirm(`Load the ${mode.name} week? Your current meals will be replaced; saved weeks stay available.`)) return;
    const next: PlanSlots = {};
    DAYS.forEach((d, i) => { next[d] = { dinner: mode.dinners[i] }; });
    const ok = await write(next, { name: `${mode.name} week`, source: `mode-${mode.id}`, reset: true });
    if (ok) { setAiReason(null); toast.success(`${mode.name} week loaded — grocery list updated`); }
  }

  const dayProtein = (d: Day) => SLOTS.reduce((sum, slot) => { const id = slots[d]?.[slot]; return sum + (id ? RECIPE_BY_ID[id]?.nutrition.protein ?? 0 : 0); }, 0);
  const dayCount = (d: Day) => SLOTS.filter((s) => slots[d]?.[s]).length;
  const weekMeals = DAYS.reduce((n, d) => n + dayCount(d), 0);
  const weekRecipes = [...new Set(DAYS.flatMap((d) => SLOTS.map((s) => slots[d]?.[s]).filter((id): id is string => Boolean(id))))].map((id) => RECIPE_BY_ID[id]).filter(Boolean);
  const prepPlan = plan.data ? buildPrepPlan(slots, Number(profile.data?.servings ?? 1) || 1) : null;
  const storage = prepPlan?.storage ?? [];
  const groceryLeft = plan.data ? groceryCounts(buildGrocery(slots), (pantry.data ?? []).map((x) => x.name), new Set(plan.data.grocery_checked ?? []), readCustomGrocery()).left : 0;
  const prepMins = prepPlan?.stats.totalMinutes ?? 0;
  const prepTime = prepMins >= 60 ? `${Math.floor(prepMins / 60)}h ${prepMins % 60 ? `${prepMins % 60}m` : ""}`.trim() : `${prepMins}m`;
  const freezerItems = storage.filter((x) => x.where === "freezer");
  const recipeByTitle = new Map(weekRecipes.map((r) => [r.title, r]));

  const addMeal = () => {
    const empty = SLOTS.find((s) => !slots[selected]?.[s]);
    if (empty) setPicker({ day: selected, slot: empty });
    else toast.info(`${DAY_LABEL[selected]} is full — swap a meal instead.`);
  };

  const toolBtn = "flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-semibold text-primary hover:border-primary/50";

  const mealActions = (d: Day, s: Slot) => (
    <>
      <button onClick={() => setPicker({ day: d, slot: s })} className="rounded-full p-1.5 text-primary hover:bg-muted" aria-label={`Swap ${s}`} title="Swap"><RefreshCw className="h-4 w-4" /></button>
      <button onClick={() => setSlot(d, s, null)} className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive" aria-label={`Remove ${s}`} title="Remove"><X className="h-4 w-4" /></button>
    </>
  );

  return (
    <div className="planner-page">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-4xl leading-tight text-[#173D26]">Planner <Leaf className="h-6 w-6 text-[#2A5F3A]" /></h1>
          <p className="mt-1 text-sm text-muted-foreground">{plan.data?.name ?? "Your week at a glance"}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setStartOpen(true)} className={toolBtn}><BookOpen className="h-3.5 w-3.5" /> Cookbook weeks</button>
          <button onClick={() => setAiOpen(true)} className="flex items-center gap-1.5 rounded-full bg-gold px-3 py-1.5 text-xs font-semibold text-gold-foreground"><Sparkles className="h-3.5 w-3.5" /> Suggest a week</button>
          <button disabled={!weekRecipes.length} onClick={() => window.print()} className={`${toolBtn} disabled:opacity-50`}><Printer className="h-3.5 w-3.5" /> Fridge sheet</button>
          {plan.data && <Link to="/prep-app/plans" className={toolBtn}><Save className="h-3.5 w-3.5" /> Saved weeks</Link>}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full border bg-card px-4 py-1.5 text-sm font-semibold text-primary">{fmtDay("mon")} – {fmtDay("sun")}</span>
        <label className="flex items-center gap-2 text-xs font-semibold text-primary">Protein target
          <input aria-label="Daily protein target (g)" type="number" min={20} max={200} step={5} value={proteinTarget}
            onChange={(e) => setProteinTarget(Math.min(200, Math.max(20, Number(e.target.value) || 100)))}
            className="w-16 rounded-full border border-input bg-white px-2.5 py-1.5 text-center text-sm" /> g/day
        </label>
        <Link to="/prep-app/grocery" className="text-sm font-semibold text-[#2A5F3A]">Grocery list →</Link>
      </div>

      {aiReason && (
        <div className="mb-5 rounded-2xl border border-gold/40 bg-accent p-4 text-sm">
          <p className="eyebrow">Your cookbook week</p>
          <p className="mt-1">{aiReason}</p>
        </div>
      )}

      {!plan.data && !plan.isLoading && (
        <div className="mb-6 rounded-2xl border border-dashed bg-card p-5 text-sm text-muted-foreground">
          Start from one of the cookbook's weekly plans, let us suggest one, or tap any <Plus className="inline h-3.5 w-3.5" /> below to build your own.
        </div>
      )}


      <section aria-label="Preset weeks" className="mb-5 rounded-[1.25rem] border bg-[#FAF6EE] p-4">
        <h2 className="font-display text-xl text-[#173D26]">Pick the week that fits your life</h2>
        <p className="mt-1 text-sm text-muted-foreground">Tap a mode to load 7 dinners. Your grocery list builds itself — swap any meal after.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {PRESET_MODES.map((m) => (
            <button key={m.id} type="button" onClick={() => loadMode(m)} className="rounded-2xl border bg-white p-3 text-left shadow-sm transition-colors hover:border-[#2A5F3A]">
              <span className="block font-display text-base font-bold text-[#2A5F3A]">{m.name}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{m.blurb}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Day pills */}
      <nav aria-label="Choose a day" className="mb-4 grid grid-cols-7 gap-1.5">
        {DAYS.map((d) => {
          const active = d === selected;
          return (
            <button key={d} type="button" onClick={() => setSelected(d)} aria-pressed={active}
              className={`flex flex-col items-center rounded-xl border py-2 transition-colors ${active ? "border-[#2A5F3A] bg-[#2A5F3A] text-white shadow-sm" : "bg-card text-primary hover:bg-muted"}`}>
              <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">{d[0]}</span>
              <span className="font-display text-base font-bold leading-tight">{dateForDay(d).getDate()}</span>
              <span className={`mt-0.5 h-1 w-1 rounded-full ${dayCount(d) ? (active ? "bg-white" : "bg-[#2A5F3A]") : "bg-transparent"}`} />
            </button>
          );
        })}
      </nav>

      {/* Mobile: selected day only */}
      <section className="space-y-2.5 lg:hidden" aria-label={`${DAY_LABEL[selected]} meals`}>
        <p className="text-xs font-semibold text-muted-foreground">{DAY_LABEL[selected]} · {dayProtein(selected)}g protein{profile.data?.protein_target ? ` / ${profile.data.protein_target}g` : ""}</p>
        {SLOTS.map((s) => {
          const id = slots[selected]?.[s];
          const r = id ? RECIPE_BY_ID[id] : null;
          return r ? (
            <div key={s} className="flex items-center gap-3 rounded-[1.25rem] border bg-card p-3 shadow-sm">
              <Link to="/prep-app/recipes/$id" params={{ id: r.id }} className="shrink-0"><PrepImage src={r.image} alt={r.title} className="h-16 w-16 rounded-xl object-cover" /></Link>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{s}</p>
                <Link to="/prep-app/recipes/$id" params={{ id: r.id }} className="line-clamp-2 text-sm font-semibold leading-snug text-primary">{r.title}</Link>
                <p className="mt-0.5 text-xs text-muted-foreground">{r.totalMinutes} min · {r.nutrition.calories} kcal</p>
              </div>
              <div className="flex shrink-0 flex-col">{mealActions(selected, s)}</div>
            </div>
          ) : (
            <button key={s} onClick={() => setPicker({ day: selected, slot: s })} className="flex w-full items-center gap-3 rounded-[1.25rem] border border-dashed bg-card/60 p-3 text-left text-sm text-muted-foreground hover:border-primary">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-muted"><Plus className="h-5 w-5" /></span>
              <span><span className="block text-[11px] font-bold uppercase tracking-wider">{s}</span>Add a meal</span>
            </button>
          );
        })}
      </section>

      {/* Desktop: 7-column week grid */}
      <section className="hidden grid-cols-7 gap-2.5 lg:grid" aria-label="Week grid">
        {DAYS.map((d) => (
          <div key={d} className={`space-y-2 rounded-[1.25rem] border p-2 ${d === selected ? "border-[#2A5F3A]/50 bg-card shadow-sm" : "bg-card/60"}`}>
            <button type="button" onClick={() => setSelected(d)} aria-pressed={d === selected}
              className={`w-full rounded-xl py-1.5 text-center ${d === selected ? "bg-[#2A5F3A] text-white" : "text-primary hover:bg-muted"}`}>
              <span className="block text-[11px] font-bold uppercase tracking-wider opacity-80">{d}</span>
              <span className="block font-display text-base font-bold leading-tight">{dateForDay(d).getDate()}</span>
            </button>
            {SLOTS.map((s) => {
              const id = slots[d]?.[s];
              const r = id ? RECIPE_BY_ID[id] : null;
              return r ? (
                <div key={s} className="overflow-hidden rounded-xl border bg-white">
                  <Link to="/prep-app/recipes/$id" params={{ id: r.id }}><PrepImage src={r.image} alt={r.title} className="h-16 w-full object-cover" /></Link>
                  <div className="p-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{s}</p>
                    <Link to="/prep-app/recipes/$id" params={{ id: r.id }} className="line-clamp-2 text-xs font-semibold leading-snug text-primary">{r.title}</Link>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{r.totalMinutes} min · {r.nutrition.calories} kcal</p>
                    <div className="mt-1 flex justify-end">{mealActions(d, s)}</div>
                  </div>
                </div>
              ) : (
                <button key={s} onClick={() => setPicker({ day: d, slot: s })} className="flex w-full flex-col items-center gap-1 rounded-xl border border-dashed py-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:border-primary">
                  <Plus className="h-4 w-4" /> {s}
                </button>
              );
            })}
            <p className="pb-1 text-center text-[11px] font-semibold text-gold">{dayProtein(d)}g protein</p>
          </div>
        ))}
      </section>

      {/* Freezer plan + weekly summary */}
      <div className="mt-5 grid items-stretch gap-4 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-[1.5rem] bg-[#E9F1E2] p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold text-[#173D26]"><Snowflake className="h-5 w-5 text-[#2A5F3A]" /> Freezer Plan</h2>
            <Link to="/prep-app/kitchen" className="text-sm font-semibold text-[#2A5F3A]">View all ›</Link>
          </div>
          {freezerItems.length ? (
            <>
              <p className="mt-2 font-semibold text-primary">{freezerItems.length} meal{freezerItems.length === 1 ? "" : "s"} to freeze</p>
              <p className="text-sm text-muted-foreground">{freezerItems.map((x) => x.recipe).join(" · ")}</p>
              <div className="mt-3 grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(7.5rem, 1fr))" }}>
                {freezerItems.map((x) => {
                  const r = recipeByTitle.get(x.recipe);
                  return (
                    <div key={x.recipe} className="min-w-0">
                      <PrepImage src={r?.image} alt={x.recipe} className="h-20 w-full rounded-xl object-cover" />
                      <p className="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-primary">{x.recipe}</p>
                      <p className="text-[11px] text-muted-foreground">{x.eatBy}</p>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">{weekMeals ? "Nothing needs freezing this week — later-week freezer-friendly meals will show here." : "Plan some meals and your freezer plan will appear here."}</p>
          )}
        </section>

        <section className="rounded-[1.5rem] border bg-card p-5">
          <h2 className="font-semibold text-[#173D26]">Weekly Summary</h2>
          <p className="mt-1 text-sm text-muted-foreground">{plural(weekMeals, "meal")} planned · 100% vegan</p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {[
              { value: String(weekMeals), label: "Meals planned" },
              { value: String(freezerItems.length), label: freezerItems.length === 1 ? "Freezer meal" : "Freezer meals" },
              { value: String(groceryLeft), label: "Grocery items left" },
              { value: prepMins ? prepTime : "—", label: "Total prep time" },
            ].map((t) => (
              <div key={t.label} className="rounded-2xl bg-[#FAF6EE] px-3.5 py-3">
                <p className="font-display text-2xl font-extrabold leading-none text-[#173D26]">{t.value}</p>
                <p className="mt-1.5 text-xs font-semibold text-[#41584A]">{t.label}</p>
              </div>
            ))}
          </div>
          <Link to="/prep-app/grocery" className="mt-3 block rounded-full border border-[#2A5F3A]/30 py-2.5 text-center text-sm font-bold text-[#2A5F3A] hover:bg-[#EAF2E4]">View grocery list</Link>
        </section>
      </div>

      <div className="mt-5 flex flex-col items-center gap-2 lg:flex-row">
        <button onClick={addMeal} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2A5F3A] py-3.5 font-bold text-white shadow-sm hover:bg-[#234f30] lg:w-auto lg:px-8">
          <Plus className="h-5 w-5" /> Add Meal
        </button>
        <button onClick={() => runAi("smart")} disabled={aiBusy || save.isPending || profile.isLoading || pantry.isLoading}
          className="flex items-center gap-1.5 py-1 text-sm font-semibold text-[#2A5F3A] disabled:opacity-60">
          <Sparkles className="h-4 w-4" /> {aiBusy ? "Building your week…" : "Auto-fill week"}
        </button>
      </div>

      {weekRecipes.length > 0 && <section className="mt-8 border-t border-border pt-6">
        <h2 className="text-xl font-bold text-primary">This week's storage & reheating</h2>
        <p className="mt-2 text-sm text-muted-foreground">Refrigerate within 2 hours at 4°C / 40°F or below. Freeze suitable later-week portions, or cook a fresh batch midweek. Follow the recipe's shorter storage limit.</p>
        <div className="mt-4 divide-y divide-border">{weekRecipes.map((r) => <div key={r.id} className="py-3"><Link to="/prep-app/recipes/$id" params={{ id: r.id }} className="font-semibold text-primary">{r.title}</Link><dl className="mt-1 grid gap-2 text-xs sm:grid-cols-3"><div><dt className="font-semibold">Fridge</dt><dd>{r.storage.fridge || "No recipe-specific guidance; prepare fresh."}</dd></div><div><dt className="font-semibold">Freezer</dt><dd>{r.freezer ? r.storage.freezer || "See recipe before freezing." : "Not marked freezer-friendly; prepare a fresh batch."}</dd></div><div><dt className="font-semibold">Reheat</dt><dd>{r.storage.reheat || "Follow the recipe's serving instructions."}</dd></div></dl></div>)}</div>
      </section>}
      <FridgeSheet slots={slots} servings={profile.data?.servings ?? 1} />

      {picker && (
        <RecipePicker
          open onOpenChange={(o) => !o && setPicker(null)}
          slot={picker.slot} currentId={slots[picker.day]?.[picker.slot]} avoid={avoid}
          onPick={(id) => setSlot(picker.day, picker.slot, id)}
        />
      )}

      <Dialog open={startOpen} onOpenChange={setStartOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="font-display text-primary">Start from the cookbook</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">This replaces the meals in your current week. Your saved weeks stay safe.</p>
          <div className="space-y-2">
            {COOKBOOK_PLANS.map((p) => (
              <button key={p.id} onClick={async () => { await write(p.slots, { name: p.name, source: p.id, reset: true }); setAiReason(null); setStartOpen(false); toast.success(`${p.name} loaded`); }}
                className="w-full rounded-xl border p-3 text-left hover:border-primary">
                <p className="font-semibold text-primary">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.blurb} · Cookbook p.{p.page}</p>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="font-display text-primary">Suggest a week</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">We'll pick recipes from your cookbook only — using your preferences and what's in your pantry. You can swap anything after.</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["⚡ Under 25 mins", "Quick meals under 25 minutes"],
              ["💪 Max protein", "Maximum protein, aim for 100g+ per day"],
              ["🥣 Pantry clean-out", "Use up as much of my pantry as possible"],
              ["🥗 Light & fresh", "Light and fresh meals"],
            ].map(([label, preset]) => (
              <button key={label} type="button" disabled={aiBusy} onClick={() => runAi(preset)}
                className="rounded-xl border bg-card px-3 py-2.5 text-left text-sm font-semibold text-primary hover:border-primary disabled:opacity-60">{label}</button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Tap a quick pick to build instantly, or describe your week:</p>
          <Textarea placeholder="Anything for this week? e.g. quick dinners, use up chickpeas" value={aiNote} onChange={(e) => setAiNote(e.target.value)} maxLength={300} />
          <button onClick={() => runAi()} disabled={aiBusy} className="flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 font-semibold text-primary-foreground disabled:opacity-60">
            <Sparkles className="h-4 w-4" /> {aiBusy ? "Planning your week…" : "Build my week"}
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
