import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Leaf, ShoppingBasket } from "lucide-react";
import { useCurrentPlan, usePantry, useProfile } from "@/prep-kit/lib/data";
import { buildGrocery, inPantry, planRecipeCounts } from "@/prep-kit/lib/grocery";
import { estimateGrocery, readBudget, saveBudget, suggestedBudget } from "@/prep-kit/lib/budget";
import { DAYS, SLOTS } from "@/prep-kit/data/types";
import { RECIPE_BY_ID } from "@/prep-kit/data/content";
import { CARD, EYEBROW, SubHeader } from "@/prep-kit/components/ProfileKit";

export const Route = createFileRoute("/_authenticated/prep-app/budget")({
  head: () => ({ meta: [{ title: "Budget & Spending — Planted & Simple" }, { name: "description", content: "Your weekly grocery estimate against your budget." }] }),
  component: BudgetPage,
});

/* Per-aisle estimate weights, mirroring budget.ts, for the category split. */
const AISLE_PRICE: Record<string, number> = {
  Produce: 2.4, "Plant Proteins": 3.2, "Grains & Bread": 3.0, "Canned & Jarred": 1.8,
  "Sauces & Condiments": 3.6, "Spices & Seasonings": 3.4, "Nuts, Seeds & Butters": 5.2,
  "Plant Milks & Chilled": 4.0, Frozen: 3.4, "Baking & Sweeteners": 4.2, Other: 3.0,
};
const BAR_COLORS = ["#2A5F3A", "#C9A86A", "#7FA98C", "#D8C9A3", "#4C7A5B", "#B7C9B2"];

function BudgetPage() {
  const plan = useCurrentPlan();
  const pantry = usePantry();
  const profile = useProfile();
  const [budget, setBudget] = useState<number | null>(() => readBudget());

  const slots = plan.data?.slots ?? {};
  const planned = [...planRecipeCounts(slots).values()].reduce((a, b) => a + b, 0);
  const items = useMemo(() => (plan.data ? buildGrocery(slots) : []), [plan.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const pantryNames = (pantry.data ?? []).map((x) => x.name);
  const estimate = estimateGrocery(items, pantryNames);
  const toBuy = items.filter((i) => !inPantry(i, pantryNames));
  const ticked = plan.data?.grocery_checked.length ?? 0;
  const suggested = suggestedBudget(estimate);
  const pct = budget ? Math.min(100, Math.round((estimate / budget) * 100)) : 0;
  const left = budget !== null ? budget - estimate : null;

  const categories = useMemo(() => {
    const by = new Map<string, number>();
    for (const i of toBuy) by.set(i.aisle, (by.get(i.aisle) ?? 0) + (AISLE_PRICE[i.aisle] ?? 3));
    return [...by.entries()].map(([name, amt]) => ({ name, amt })).sort((a, b) => b.amt - a.amt).slice(0, 6);
  }, [items, pantry.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const proteinPerDay = DAYS.map((d) => SLOTS.reduce((sum, slot) => { const id = slots[d]?.[slot]; return sum + (id ? RECIPE_BY_ID[id]?.nutrition.protein ?? 0 : 0); }, 0));
  const mealsPerDay = DAYS.map((d) => SLOTS.filter((s) => slots[d]?.[s]).length);
  const target = profile.data?.protein_target ?? 100;
  const maxProtein = Math.max(target, ...proteinPerDay, 1);
  const todayIdx = (new Date().getDay() + 6) % 7; // DAYS starts Monday

  return (
    <div className="mx-auto max-w-2xl">
      <SubHeader title="Budget & Spending" />

      {/* Deep green summary card — mockup screen 05, real estimate */}
      <section className="overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#2A5F3A] to-[#173D26] p-5 text-white shadow-[0_16px_40px_rgba(23,61,38,.3)]">
        <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#C9A86A]">Estimated this week</p>
        {planned ? (
          <>
            <p className="mt-2 font-display text-5xl font-extrabold leading-none">
              ${estimate.toFixed(0)}
              {budget !== null && <span className="text-lg font-semibold text-white/70"> / ${budget.toFixed(0)} budget</span>}
            </p>
            {budget !== null ? (
              <>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20">
                  <div className={`h-full rounded-full transition-all ${left !== null && left < 0 ? "bg-[#E08A7B]" : "bg-[#C9A86A]"}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-2 flex justify-between text-xs font-bold">
                  <span className="text-white/80">{pct}% of weekly budget</span>
                  <span className="text-[#F5E7C6]">{left !== null && left >= 0 ? `$${left.toFixed(0)} left` : `$${Math.abs(left ?? 0).toFixed(0)} over`}</span>
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-white/80">No budget set yet — set one below and we'll track your pace. Suggested from this week: ${suggested}.</p>
            )}
            <p className="mt-3 text-xs text-white/70">{toBuy.length} item{toBuy.length === 1 ? "" : "s"} to buy · {ticked} ticked off · pantry staples already excluded</p>
          </>
        ) : (
          <>
            <p className="mt-2 font-display text-3xl font-bold leading-tight">Nothing planned yet</p>
            <p className="mt-2 text-sm text-white/80">Plan a week and your grocery estimate will appear here, measured against your budget.</p>
            <Link to="/prep-app/planner" className="mt-4 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-[#173D26]">Open the planner</Link>
          </>
        )}
      </section>

      {/* Set / adjust budget */}
      <section className={`${CARD} mt-5 p-4`}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-2 text-sm font-bold text-[#173D26]"><ShoppingBasket className="h-4 w-4 text-[#2A5F3A]" /> Weekly budget</span>
          <span className="ml-auto flex items-center gap-2">
            <span className="text-sm font-bold text-[#41584A]">$</span>
            <input type="number" min={10} step={5} value={budget ?? ""} placeholder={String(suggested)} aria-label="Weekly budget in dollars"
              onChange={(e) => { const v = Number(e.target.value); if (v > 0) { setBudget(v); saveBudget(v); } else setBudget(null); }}
              className="h-11 w-24 rounded-full border border-[#2A5F3A]/20 bg-[#FAF6EE] px-3 text-center text-sm font-extrabold text-[#173D26] outline-none focus:border-[#2A5F3A]" />
          </span>
        </div>
        {!budget && planned > 0 && (
          <button type="button" onClick={() => { setBudget(suggested); saveBudget(suggested); }}
            className="mt-3 w-full rounded-full bg-[#2A5F3A] py-3 text-sm font-extrabold text-white">
            Set your weekly budget · use suggested ${suggested}
          </button>
        )}
        <p className="mt-2 text-xs text-[#41584A]">Estimates use typical US prices per item — your store total will differ a little.</p>
      </section>

      {planned > 0 && (
        <>
          {/* Day pills */}
          <section className={`${CARD} mt-5 p-4`}>
            <div className="grid grid-cols-7 gap-1.5">
              {DAYS.map((d, i) => (
                <div key={d} className={`rounded-2xl px-1 py-2.5 text-center ${i === todayIdx ? "bg-[#2A5F3A] text-white shadow" : "bg-[#FAF6EE] text-[#173D26]"}`}>
                  <span className="block text-[11px] font-extrabold uppercase">{d[0]}</span>
                  <span className={`mt-0.5 block text-[11px] font-semibold ${i === todayIdx ? "text-white/80" : "text-[#41584A]"}`}>{d}</span>
                  <span className="mt-1 block text-xs font-extrabold">{mealsPerDay[i] ? `${mealsPerDay[i]} meal${mealsPerDay[i] === 1 ? "" : "s"}` : "—"}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Protein by day chart (real planned data, in place of invented daily spend) */}
          <p className={`${EYEBROW} mb-2 mt-7 px-1`}>Protein Planned by Day</p>
          <section className={`${CARD} p-5`}>
            <div className="flex h-36 items-end gap-2" role="img" aria-label={`Protein planned per day: ${DAYS.map((d, i) => `${d} ${proteinPerDay[i]} grams`).join(", ")}. Target ${target} grams.`}>
              {proteinPerDay.map((n, i) => (
                <div key={DAYS[i]} className="flex flex-1 flex-col items-center gap-1.5" title={`${DAYS[i]}: ${n}g protein planned`}>
                  <span className="text-[11px] font-extrabold text-[#41584A]">{n ? `${n}g` : ""}</span>
                  <div className={`w-full max-w-10 rounded-t-lg transition-all ${n >= target ? "bg-[#2A5F3A]" : "bg-[#A8C3AC]"}`}
                    style={{ height: `${Math.max(4, (n / maxProtein) * 104)}px` }} />
                  <span className="text-[11px] font-bold uppercase text-[#41584A]">{DAYS[i][0]}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-[#41584A]">Deep green days hit your {target}g target.</p>
          </section>

          {/* Categories */}
          {categories.length > 0 && (
            <>
              <p className={`${EYEBROW} mb-2 mt-7 px-1`}>Categories</p>
              <section className={`${CARD} space-y-3.5 p-5`}>
                {categories.map((c, i) => {
                  const share = estimate > 0 ? Math.round((c.amt / estimate) * 100) : 0;
                  return (
                    <div key={c.name} className="flex items-center gap-3">
                      <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: BAR_COLORS[i % BAR_COLORS.length] }} />
                      <span className="w-36 flex-none truncate text-sm font-semibold text-[#173D26]">{c.name}</span>
                      <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[#E7DFCE]">
                        <span className="block h-full rounded-full" style={{ width: `${share}%`, background: BAR_COLORS[i % BAR_COLORS.length] }} />
                      </span>
                      <span className="w-10 flex-none text-right text-xs font-bold text-[#41584A]">{share}%</span>
                      <span className="w-12 flex-none text-right text-sm font-extrabold text-[#173D26]">${c.amt.toFixed(0)}</span>
                    </div>
                  );
                })}
              </section>
            </>
          )}

          <p className="mt-5 flex items-start gap-2.5 rounded-[1.25rem] bg-[#EAF2E4] px-4 py-3.5 text-sm font-semibold leading-relaxed text-[#173D26]">
            <Leaf className="mt-0.5 h-4 w-4 flex-none text-[#2A5F3A]" />
            {budget === null
              ? "Set a budget above and we'll show your pace here each week."
              : left !== null && left >= 0
                ? "Good pace — you're on track to stay under budget this week."
                : "This week runs over budget. Swapping one dinner for a pantry staple usually brings it back."}
          </p>
          <Link to="/prep-app/grocery" className="mt-4 block text-center text-sm font-extrabold text-[#2A5F3A] underline decoration-[#C9A86A] decoration-2 underline-offset-4">
            Open this week's grocery list →
          </Link>
        </>
      )}
    </div>
  );
}
