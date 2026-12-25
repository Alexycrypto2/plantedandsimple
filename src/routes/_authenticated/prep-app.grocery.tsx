import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Check, Archive, Share2, Copy, ShoppingBasket, Printer, Plus, X, Leaf } from "lucide-react";
import { Empty } from "@/prep-kit/components/AppShell";
import { AISLES, buildGrocery, inPantry, groceryCounts, pantryCoverageLabel, plural, CUSTOM_GROCERY_KEY, type CustomGroceryItem } from "@/prep-kit/lib/grocery";
import { estimateGrocery, readBudget, saveBudget, suggestedBudget } from "@/prep-kit/lib/budget";
import { useCurrentPlan, usePantry, usePantryMutations, useSavePlan } from "@/prep-kit/lib/data";

export const Route = createFileRoute("/_authenticated/prep-app/grocery")({
  head: () => ({ meta: [{ title: "Grocery list — Planted & Simple" }, { name: "description", content: "Your week's shopping list, grouped by aisle." }, { property: "og:title", content: "Grocery list — Planted & Simple" }, { property: "og:description", content: "Shopping list grouped by aisle." }] }),
  component: Grocery,
});

type CustomItem = CustomGroceryItem;

function Header({ sub, onShare, copied }: { sub?: string; onShare?: () => void; copied?: boolean }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold text-[#173D26] sm:text-4xl">Grocery List <Leaf className="h-5 w-5 text-[#2A5F3A]" /></h1>
        {sub && <p className="mt-1 text-sm text-[#41584A]">{sub}</p>}
      </div>
      {onShare && (
        <div className="flex items-center gap-2 print:hidden">
          <button onClick={() => window.print()} className="hidden items-center gap-2 rounded-full border border-[#2A5F3A]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#173D26] sm:flex"><Printer className="h-4 w-4" /> Print</button>
          <div className="flex flex-col items-center gap-0.5">
            <button onClick={onShare} aria-label="Share grocery list" className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2A5F3A] text-white shadow-[0_10px_24px_rgba(42,95,58,.3)]"><Share2 className="h-5 w-5" /></button>
            <span className="text-[11px] font-medium text-[#41584A]">{copied ? "Copied!" : "Share"}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Grocery() {
  const plan = useCurrentPlan();
  const pantry = usePantry();
  const { add } = usePantryMutations();
  const save = useSavePlan();
  const [shopping, setShopping] = useState(false);
  const [copied, setCopied] = useState(false);
  const [budget, setBudget] = useState<number | null>(() => readBudget());
  const [custom, setCustom] = useState<CustomItem[]>(() => { try { const v = JSON.parse(localStorage.getItem(CUSTOM_GROCERY_KEY) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } });
  const [draft, setDraft] = useState("");
  useEffect(() => { try { localStorage.setItem(CUSTOM_GROCERY_KEY, JSON.stringify(custom)); } catch { /* ignore */ } }, [custom]);

  const items = useMemo(() => (plan.data ? buildGrocery(plan.data.slots) : []), [plan.data]);
  const pantryNames = (pantry.data ?? []).map((p) => p.name);
  const checked = new Set(plan.data?.grocery_checked ?? []);

  async function shareListEarly() {
    const text = ["PlantedAndSimple grocery list", "", "My extras", ...custom.map((c) => `- ${c.name}`)].join("\n");
    try { if (navigator.share) { await navigator.share({ title: "Grocery list", text }); return; } throw new Error("no share"); }
    catch { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard unavailable */ } }
  }
  if (plan.isLoading) {
    return (<><Header sub="Building your list…" /><div className="animate-pulse space-y-3" aria-label="Loading grocery list"><div className="h-16 rounded-3xl bg-muted" /><div className="h-28 rounded-3xl bg-muted" /><div className="h-40 rounded-3xl bg-muted" /></div></>);
  }
  if (!plan.data || !items.length) {
    return (<><Header sub={custom.length ? `${plural(custom.length, "item")} · 1 category` : undefined} onShare={custom.length ? shareListEarly : undefined} copied={copied} /><Empty title="Nothing to shop for yet">Add meals to your week and your list builds itself. <Link to="/prep-app/planner" className="font-semibold text-primary underline">Open the planner</Link></Empty>
      {custom.length > 0 && <ul className="mt-5 divide-y divide-[#2A5F3A]/8 rounded-3xl border border-[#2A5F3A]/10 bg-white px-4">{custom.map((c) => (
        <li key={c.id} className="flex items-center gap-2.5 py-3">
          <button onClick={() => setCustom(custom.map((x) => x.id === c.id ? { ...x, done: !x.done } : x))} aria-label={c.done ? `Untick ${c.name}` : `Tick ${c.name}`} className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 ${c.done ? "border-[#2A5F3A] bg-[#2A5F3A] text-white" : "border-[#2A5F3A]/35 bg-white"}`}>{c.done && <Check className="h-3.5 w-3.5" />}</button>
          <span className={`flex-1 text-sm font-semibold text-[#173D26] ${c.done ? "opacity-50 line-through" : ""}`}>{c.name}</span>
          <button onClick={() => setCustom(custom.filter((x) => x.id !== c.id))} aria-label={`Remove ${c.name}`} className="rounded-full p-1 text-[#41584A] hover:text-[#C0392B]"><X className="h-4 w-4" /></button>
        </li>))}</ul>}
      <AddItem draft={draft} setDraft={setDraft} custom={custom} setCustom={setCustom} /></>);
  }

  function toggle(key: string) {
    if (!plan.data) return;
    const next = new Set(checked);
    next.has(key) ? next.delete(key) : next.add(key);
    save.mutate({ id: plan.data.id, grocery_checked: [...next] });
  }

  const rawEstimate: unknown = estimateGrocery(items, pantryNames);
  const estimate = typeof rawEstimate === "number" ? rawEstimate : Number((rawEstimate as { total?: number; estimate?: number } | null)?.total ?? (rawEstimate as { estimate?: number } | null)?.estimate ?? 0);
  const listText = () => ["PlantedAndSimple grocery list", ...AISLES.flatMap((a) => { const l = items.filter((i) => i.aisle === a && !inPantry(i, pantryNames)); return l.length ? ["", a, ...l.map((i) => `- ${i.name}`)] : []; }), ...(custom.length ? ["", "My extras", ...custom.map((c) => `- ${c.name}`)] : [])].join("\n");
  async function shareList() {
    const text = listText();
    try { if (navigator.share) { await navigator.share({ title: "Grocery list", text }); return; } throw new Error("no share"); }
    catch { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard unavailable */ } }
  }
  const visible = items.filter((i) => !shopping || !inPantry(i, pantryNames));
  const counts = groceryCounts(items, pantryNames, checked, custom);
  const { left, categories } = counts;
  const suggested = suggestedBudget(estimate);
  const pct = Math.min(100, (estimate / (budget ?? suggested)) * 100);

  return (
    <div>
      <Header sub={`${left} of ${plural(counts.toBuy, "item")} left to buy · ${plural(categories, "category", "categories")}${counts.inPantry ? ` · ${pantryCoverageLabel(counts.inPantry, counts.pantryStaples)}` : ""}`} onShare={shareList} copied={copied} />

      <button onClick={shareList} className="mb-4 flex w-full items-center gap-3 rounded-3xl bg-[#2A5F3A] px-5 py-4 text-left text-white shadow-[0_16px_40px_rgba(42,95,58,.25)] print:hidden">
        <Share2 className="h-6 w-6 flex-none" />
        <span className="flex-1"><span className="block font-display text-lg font-bold leading-tight">Share Grocery List</span><span className="block text-xs text-white/75">Send to family or notes</span></span>
        <span className="hidden flex-none rounded-full bg-white/15 px-4 py-2 text-sm font-bold sm:block">{plural(left, "item")} left</span>
        <span aria-hidden className="flex-none text-xl">→</span>
      </button>

      <section className="mb-5 rounded-3xl border border-[#2A5F3A]/10 bg-white p-5 shadow-[0_10px_30px_rgba(42,95,58,.07)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-[#173D26]"><ShoppingBasket className="h-4 w-4 text-[#2A5F3A]" /> Budget Estimate</p>
            <p className="mt-2 font-display text-4xl font-bold text-[#173D26]">${estimate.toFixed(2)} <span className="text-sm font-normal text-[#41584A]">{budget ? `of $${budget.toFixed(2)} budget` : "estimated this week"}</span></p>
            <p className="mt-1 text-xs text-[#41584A]">Rough US estimate for items not in your pantry. Your store price will differ.</p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <label className="text-xs font-semibold text-[#41584A]">Budget $
              <input type="number" min={10} step={5} value={budget ?? ""} placeholder={String(suggested)} onChange={(e) => { const v = Number(e.target.value); if (v > 0) { setBudget(v); saveBudget(v); } else setBudget(null); }} className="ml-2 w-24 rounded-full border border-[#2A5F3A]/25 bg-[#FAF6EE] px-3 py-2 text-sm font-bold text-[#173D26] outline-none focus:border-[#2A5F3A]" />
            </label>
            {!budget && <button type="button" onClick={() => { setBudget(suggested); saveBudget(suggested); }} className="rounded-full bg-[#2A5F3A] px-4 py-2 text-xs font-bold text-white">Set your weekly budget · use suggested ${suggested}</button>}
            <div className="flex gap-2 text-center">
              <span className="rounded-2xl bg-[#EAF2E4] px-3 py-2"><span className="block font-display text-lg font-bold leading-none text-[#173D26]">{left}</span><span className="text-[10px] font-bold uppercase tracking-wide text-[#41584A]">left to buy</span></span>
              <span className="rounded-2xl bg-[#FAF6EE] px-3 py-2"><span className="block font-display text-lg font-bold leading-none text-[#173D26]">{counts.inPantry}</span><span className="text-[10px] font-bold uppercase tracking-wide text-[#41584A]">covered by pantry</span></span>
              <span className="rounded-2xl bg-[#FAF6EE] px-3 py-2"><span className="block font-display text-lg font-bold leading-none text-[#173D26]">{categories}</span><span className="text-[10px] font-bold uppercase tracking-wide text-[#41584A]">categories</span></span>
            </div>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#EAF2E4]"><div className={`h-full rounded-full transition-all ${budget && estimate > budget ? "bg-[#C0392B]" : "bg-[#2A5F3A]"}`} style={{ width: `${pct}%` }} /></div>
        <div className="mt-2 flex justify-between text-xs font-semibold text-[#41584A]">
          <span>${estimate.toFixed(2)} spent</span>
          <span>{!budget ? `No budget set yet · suggested $${suggested}` : estimate <= budget ? `$${(budget - estimate).toFixed(2)} left` : `$${(estimate - budget).toFixed(2)} over budget`}</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 print:hidden">
          <button onClick={() => setShopping(!shopping)} className={`rounded-full px-4 py-2.5 text-sm font-bold ${shopping ? "bg-[#2A5F3A] text-white" : "border border-[#2A5F3A]/30 bg-white text-[#2A5F3A]"}`}>{shopping ? "Exit grocery mode" : "Grocery mode"}</button>
          <button onClick={async () => { try { await navigator.clipboard.writeText(listText()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } }} className="flex items-center gap-2 rounded-full border border-[#2A5F3A]/30 bg-white px-4 py-2.5 text-sm font-bold text-[#2A5F3A]"><Copy className="h-4 w-4" /> {copied ? "Copied!" : "Copy list"}</button>
          <button onClick={() => window.print()} className="flex items-center gap-2 rounded-full border border-[#2A5F3A]/30 bg-white px-4 py-2.5 text-sm font-bold text-[#2A5F3A] sm:hidden"><Printer className="h-4 w-4" /> Print</button>
        </div>
      </section>

      <p className="mb-4 text-sm text-[#41584A]">
        {left} of {plural(counts.toBuy, "item")} left to buy{counts.inPantry > 0 ? ` · ${pantryCoverageLabel(counts.inPantry, counts.pantryStaples)} (shown below, not counted)` : ""}{counts.extras ? ` · includes ${plural(counts.extras, "extra")}` : ""}.
        {shopping ? " Pantry items are hidden." : " Quantities show what each recipe needs (one batch as written in the cookbook)."}
      </p>

      <div className="md:columns-2 md:gap-4 xl:columns-3 2xl:columns-4">
        {AISLES.map((aisle) => {
          const list = visible.filter((i) => i.aisle === aisle);
          if (!list.length) return null;
          return (
            <section key={aisle} className="mb-4 break-inside-avoid rounded-3xl border border-[#2A5F3A]/10 bg-white p-4 shadow-[0_10px_30px_rgba(42,95,58,.06)]">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#173D26]">{aisle}</h2>
                <span className="flex items-center gap-1 text-xs font-semibold text-[#2A5F3A]"><Leaf className="h-3.5 w-3.5" /> {plural(list.filter((i) => !inPantry(i, pantryNames)).length, "item")} to buy{list.some((i) => inPantry(i, pantryNames)) ? ` · ${list.filter((i) => inPantry(i, pantryNames)).length} covered by pantry` : ""}</span>
              </div>
              <ul className="divide-y divide-[#2A5F3A]/8">
                {list.map((i) => {
                  const on = checked.has(i.key);
                  const have = inPantry(i, pantryNames);
                  return (
                    <li key={i.key} className="flex items-start gap-2.5 py-2.5">
                      <button onClick={() => toggle(i.key)} aria-label={on ? `Untick ${i.name}` : `Tick ${i.name}`} className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 ${on ? "border-[#2A5F3A] bg-[#2A5F3A] text-white" : "border-[#2A5F3A]/35 bg-white"}`}>{on && <Check className="h-3.5 w-3.5" />}</button>
                      <div className={`min-w-0 flex-1 ${on ? "opacity-50 line-through" : ""}`}>
                        <p className={`font-semibold text-[#173D26] ${shopping ? "text-base" : "text-sm"}`}>{i.name}{have && <span className="ml-2 rounded-full bg-[#EAF2E4] px-2 py-0.5 text-[10px] font-bold uppercase text-[#2A5F3A] no-underline">In pantry</span>}</p>
                        {!shopping && <p className="text-xs text-[#41584A]">{i.uses.map((u) => `${u.qty || "as needed"} · ${u.recipe}${u.times > 1 ? ` (×${u.times} meals)` : ""}`).join("  ·  ")}</p>}
                      </div>
                      {!shopping && !have && <button onClick={() => add.mutate([i.name])} className="rounded-full p-1 text-[#41584A] hover:text-[#2A5F3A]" aria-label={`I already have ${i.name}`} title="I already have this"><Archive className="h-4 w-4" /></button>}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {custom.length > 0 && (
          <section className="mb-4 break-inside-avoid rounded-3xl border border-[#2A5F3A]/10 bg-white p-4 shadow-[0_10px_30px_rgba(42,95,58,.06)]">
            <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-base font-bold text-[#173D26]">My extras</h2><span className="text-xs font-semibold text-[#2A5F3A]">{plural(custom.length, "item")}</span></div>
            <ul className="divide-y divide-[#2A5F3A]/8">
              {custom.map((c) => (
                <li key={c.id} className="flex items-center gap-2.5 py-2.5">
                  <button onClick={() => setCustom(custom.map((x) => x.id === c.id ? { ...x, done: !x.done } : x))} aria-label={c.done ? `Untick ${c.name}` : `Tick ${c.name}`} className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 ${c.done ? "border-[#2A5F3A] bg-[#2A5F3A] text-white" : "border-[#2A5F3A]/35 bg-white"}`}>{c.done && <Check className="h-3.5 w-3.5" />}</button>
                  <span className={`flex-1 text-sm font-semibold text-[#173D26] ${c.done ? "opacity-50 line-through" : ""}`}>{c.name}</span>
                  <button onClick={() => setCustom(custom.filter((x) => x.id !== c.id))} aria-label={`Remove ${c.name}`} className="rounded-full p-1 text-[#41584A] hover:text-[#C0392B]"><X className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <AddItem draft={draft} setDraft={setDraft} custom={custom} setCustom={setCustom} />
      <p className="mt-2 text-center text-xs text-[#41584A]">Aisle order · Print</p>
    </div>
  );
}

function AddItem({ draft, setDraft, custom, setCustom }: { draft: string; setDraft: (v: string) => void; custom: CustomItem[]; setCustom: (v: CustomItem[]) => void }) {
  function submit() {
    const name = draft.trim();
    if (!name) return;
    setCustom([...custom, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name, done: false }]);
    setDraft("");
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-5 flex items-center gap-2 rounded-full border border-[#2A5F3A]/20 bg-white p-1.5 shadow-[0_10px_30px_rgba(42,95,58,.06)] print:hidden">
      <Plus className="ml-3 h-4 w-4 flex-none text-[#2A5F3A]" />
      <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add item" aria-label="Add your own item" className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#173D26] outline-none placeholder:text-[#41584A]" />
      <button type="submit" className="flex-none rounded-full bg-[#2A5F3A] px-4 py-2 text-sm font-bold text-white">Add item</button>
    </form>
  );
}
