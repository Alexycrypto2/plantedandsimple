import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Check, Archive, Share2, Copy, Wallet } from "lucide-react";
import { PageHeader, Empty } from "@/prep-kit/components/AppShell";
import { AISLES, buildGrocery, inPantry } from "@/prep-kit/lib/grocery";
import { useCurrentPlan, usePantry, usePantryMutations, useSavePlan } from "@/prep-kit/lib/data";

export const Route = createFileRoute("/_authenticated/prep-app/grocery")({
  head: () => ({ meta: [{ title: "Grocery list — Planted & Simple" }, { name: "description", content: "Your week's shopping list, grouped by aisle." }, { property: "og:title", content: "Grocery list — Planted & Simple" }, { property: "og:description", content: "Shopping list grouped by aisle." }] }),
  component: Grocery,
});

function Grocery() {
  const plan = useCurrentPlan();
  const pantry = usePantry();
  const { add } = usePantryMutations();
  const save = useSavePlan();
  const [shopping, setShopping] = useState(false);
  const [copied, setCopied] = useState(false);
  const [budget, setBudget] = useState<number>(() => { try { return Number(localStorage.getItem("prep-weekly-budget")) || 85; } catch { return 85; } });

  const items = useMemo(() => (plan.data ? buildGrocery(plan.data.slots) : []), [plan.data]);
  const pantryNames = (pantry.data ?? []).map((p) => p.name);
  const checked = new Set(plan.data?.grocery_checked ?? []);

  if (!plan.isLoading && (!plan.data || !items.length)) {
    return (<><PageHeader eyebrow="Shop once" title="Grocery list" /><Empty title="Nothing to shop for yet">Add meals to your week and your list builds itself. <Link to="/prep-app/planner" className="font-semibold text-primary underline">Open the planner</Link></Empty></>);
  }

  function toggle(key: string) {
    if (!plan.data) return;
    const next = new Set(checked);
    next.has(key) ? next.delete(key) : next.add(key);
    save.mutate({ id: plan.data.id, grocery_checked: [...next] });
  }

  if (plan.isLoading) {
    return (<><PageHeader eyebrow="Shop once" title="Grocery list" /><div className="animate-pulse space-y-3" aria-label="Loading grocery list"><div className="h-16 rounded-2xl bg-muted" /><div className="h-16 rounded-2xl bg-muted" /><div className="h-16 rounded-2xl bg-muted" /></div></>);
  }

  const AISLE_PRICE: Record<string, number> = { Produce: 2.4, "Plant Proteins": 3.2, "Grains & Bread": 3.0, "Canned & Jarred": 1.8, "Sauces & Condiments": 3.6, "Spices & Seasonings": 3.4, "Nuts, Seeds & Butters": 5.2, "Plant Milks & Chilled": 4.0, Frozen: 3.4, "Baking & Sweeteners": 4.2, Other: 3.0 };
  const estimate = items.filter((i) => !inPantry(i, pantryNames)).reduce((sum, i) => sum + (AISLE_PRICE[i.aisle] ?? 3), 0);
  const listText = () => ["PlantedAndSimple grocery list", ...AISLES.flatMap((a) => { const l = items.filter((i) => i.aisle === a && !inPantry(i, pantryNames)); return l.length ? ["", a, ...l.map((i) => `- ${i.name}`)] : []; })].join("\n");
  async function shareList() {
    const text = listText();
    try { if (navigator.share) { await navigator.share({ title: "Grocery list", text }); return; } throw new Error("no share"); }
    catch { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard unavailable */ } }
  }
  const visible = items.filter((i) => !shopping || !inPantry(i, pantryNames));
  const toBuy = items.filter((i) => !inPantry(i, pantryNames));
  const left = toBuy.filter((i) => !checked.has(i.key)).length;

  return (
    <div>
      <PageHeader eyebrow="Check what you have. Then make your list." title="Grocery list">
        <button onClick={() => setShopping(!shopping)} className={`rounded-full px-4 py-2 text-sm font-semibold ${shopping ? "bg-primary text-primary-foreground" : "border bg-card text-primary"}`}>
          {shopping ? "Exit grocery mode" : "Grocery mode"}
        </button>
      </PageHeader>
      <section className="mb-5 overflow-hidden rounded-[1.75rem] bg-[#2A5F3A] p-5 text-white shadow-[0_16px_40px_rgba(42,95,58,.25)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/75"><Wallet className="h-4 w-4" /> Weekly budget estimate</p>
            <p className="mt-2 font-display text-4xl font-bold">${estimate.toFixed(2)}<span className="text-base font-normal text-white/75"> / week</span></p>
            <p className="mt-1 text-xs text-white/70">Rough US estimate for items not in your pantry. Your store price will differ.</p>
          </div>
          <label className="text-xs font-semibold text-white/80">Budget $
            <input type="number" min={10} step={5} value={budget} onChange={(e) => { const v = Number(e.target.value) || 85; setBudget(v); try { localStorage.setItem("prep-weekly-budget", String(v)); } catch { /* ignore */ } }} className="ml-2 w-20 rounded-full border-0 bg-white px-3 py-1.5 text-sm font-bold text-[#173D26] outline-none" />
          </label>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#FFC83D] transition-all" style={{ width: `${Math.min(100, budget ? (estimate / budget) * 100 : 0)}%` }} /></div>
        <p className="mt-2 text-xs font-semibold text-white/85">{estimate <= budget ? `$${(budget - estimate).toFixed(2)} under your $${budget} budget` : `$${(estimate - budget).toFixed(2)} over your $${budget} budget`}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={shareList} className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#2A5F3A]"><Share2 className="h-4 w-4" /> Share grocery list</button>
          <button onClick={async () => { try { await navigator.clipboard.writeText(listText()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } }} className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-sm font-bold text-white"><Copy className="h-4 w-4" /> {copied ? "Copied!" : "Copy list"}</button>
        </div>
      </section>
      <p className="mb-5 text-sm text-muted-foreground">
        {left} of {toBuy.length} items left to buy{items.length - toBuy.length > 0 ? ` · ${items.length - toBuy.length} already in your pantry` : ""}.
        {shopping ? " Pantry items are hidden." : " Quantities show what each recipe needs (one batch as written in the cookbook)."}
      </p>

      <div className="space-y-5">
        {AISLES.map((aisle) => {
          const list = visible.filter((i) => i.aisle === aisle);
          if (!list.length) return null;
          return (
            <section key={aisle}>
              <h2 className="eyebrow mb-2">{aisle}</h2>
              <ul className="divide-y overflow-hidden rounded-[1.5rem] border bg-card">
                {list.map((i) => {
                  const on = checked.has(i.key);
                  const have = inPantry(i, pantryNames);
                  return (
                    <li key={i.key} className="flex items-start gap-3 px-4 py-3">
                      <button onClick={() => toggle(i.key)} aria-label={on ? "Untick" : "Tick"} className={`mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border-2 ${on ? "border-[#2A5F3A] bg-[#2A5F3A] text-white" : "border-[#2A5F3A]/40"}`}>
                        {on && <Check className="h-4 w-4" />}
                      </button>
                      <div className={`min-w-0 flex-1 ${on ? "opacity-50 line-through" : ""}`}>
                        <p className={`font-semibold text-primary ${shopping ? "text-base" : "text-sm"}`}>{i.name}{have && <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase text-secondary-foreground no-underline">In pantry</span>}</p>
                        {!shopping && <p className="text-xs text-muted-foreground">{i.uses.map((u) => `${u.qty || "as needed"} · ${u.recipe}${u.times > 1 ? ` (×${u.times} meals)` : ""}`).join("  ·  ")}</p>}
                      </div>
                      {!shopping && !have && (
                        <button onClick={() => add.mutate([i.name])} className="rounded-full p-1.5 text-muted-foreground hover:text-primary" aria-label="I already have this" title="I already have this"><Archive className="h-4 w-4" /></button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
