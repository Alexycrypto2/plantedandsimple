import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Clock, Hand, Package, Printer, Refrigerator, Snowflake, Layers, Leaf, ArrowRight, MoreHorizontal } from "lucide-react";
import { KitchenLiveMode } from "@/prep-kit/components/KitchenLiveMode";
import { Empty } from "@/prep-kit/components/AppShell";
import { buildPrepPlan, STATIONS, type PrepTask } from "@/prep-kit/lib/prep";
import { RECIPE_BY_ID } from "@/prep-kit/data/content";
import { useCurrentPlan, useProfile, useSavePlan } from "@/prep-kit/lib/data";
import { plural } from "@/prep-kit/lib/grocery";
import { PrepImage } from "@/prep-kit/components/PrepImage";

export const Route = createFileRoute("/_authenticated/prep-app/kitchen")({
  head: () => ({ meta: [{ title: "Prep day — Planted & Simple" }, { name: "description", content: "Your station-by-station prep-day workflow with combined batch amounts." }, { property: "og:title", content: "Prep day — Planted & Simple" }, { property: "og:description", content: "Prep once, eat all week." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Prep,
});

const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ""}`.trim() : `${m}m`);
const fmtLong = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} hrs${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`);

function prepDateLabel(day: string) {
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const target = names.indexOf(day);
  const d = new Date();
  if (target >= 0) d.setDate(d.getDate() + ((target - d.getDay() + 7) % 7));
  return d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}

function Header({ sub }: { sub?: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold text-[#173D26] sm:text-4xl">Prep Day <Leaf className="h-5 w-5 text-[#2A5F3A]" /></h1>
        {sub && <p className="mt-1 text-sm text-[#41584A]">{sub}</p>}
      </div>
      <button onClick={() => window.print()} aria-label="Print prep day" title="Print" className="flex h-10 w-10 items-center justify-center rounded-full border border-[#2A5F3A]/15 bg-white text-[#173D26] print:hidden"><MoreHorizontal className="h-5 w-5" /></button>
    </div>
  );
}

function Prep() {
  const plan = useCurrentPlan();
  const profile = useProfile();
  const save = useSavePlan();
  const [mode, setMode] = useState<"stations" | "timeline">("timeline");
  const [live, setLive] = useState(false);
  const servings = Number(profile.data?.servings ?? 1) || 1;
  const prepDay = profile.data?.prep_day ?? "Sunday";
  const p = useMemo(() => (plan.data ? buildPrepPlan(plan.data.slots, servings) : null), [plan.data, servings]);
  const done = new Set(plan.data?.prep_done ?? []);

  if (!plan.isLoading && (!p || p.batches.length === 0)) {
    return (<div className="space-y-5"><Header sub={prepDateLabel(prepDay)} /><Empty title="Plan a few meals first">Your prep-day workflow is built from this week's recipes. <Link to="/prep-app/planner" className="font-semibold text-primary underline">Open the planner</Link></Empty></div>);
  }
  if (!p) return (<div className="space-y-5"><Header sub={prepDateLabel(prepDay)} /><div className="animate-pulse space-y-3" aria-label="Loading prep day"><div className="h-52 rounded-3xl bg-muted" /><div className="h-16 rounded-3xl bg-muted" /><div className="h-16 rounded-3xl bg-muted" /></div></div>);

  function toggle(id: string) {
    if (!plan.data) return;
    const next = new Set(done);
    next.has(id) ? next.delete(id) : next.add(id);
    save.mutate({ id: plan.data.id, prep_done: [...next] });
  }

  const completed = p.tasks.filter((t) => done.has(t.id)).length;
  const pct = p.tasks.length ? Math.round((completed / p.tasks.length) * 100) : 0;
  const hero = p.batches[0]?.recipe;
  const freezer = p.storage.filter((s) => s.where === "freezer");
  const fridge = p.storage.filter((s) => s.where !== "freezer");
  const imageFor = (title: string) => p.batches.find((b) => b.recipe.title === title)?.recipe.image ?? Object.values(RECIPE_BY_ID).find((r) => r.title === title)?.image;
  const portionsFor = (title: string) => p.batches.find((b) => b.recipe.title === title)?.meals;

  return (
    <div className="space-y-6">
      <KitchenPrintSheet tasks={p.tasks} storage={p.storage} title={`Prep day · ${prepDay} · serving ${servings}`} />
      {live && <KitchenLiveMode tasks={p.tasks} done={done} onToggle={toggle} onClose={() => setLive(false)} />}
      <Header sub={`${prepDateLabel(prepDay)} · serving ${servings}`} />

      {/* Hero + timeline side by side on desktop; stacked hero → timeline → freezer on mobile */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start">
        <section className="relative overflow-hidden rounded-3xl shadow-[0_16px_40px_rgba(42,95,58,.18)] lg:col-start-1 lg:row-start-1">
          <PrepImage src={hero?.image} alt={hero?.title ?? "Prep day"} className="h-56 w-full object-cover sm:h-64 lg:h-72" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="font-display text-2xl font-bold">{prepDay} Prep</p>
            <p className="text-sm text-white/90">{fmtLong(p.stats.totalMinutes)} · {plural(p.batches.length, "recipe")} · {plural(p.stats.containers, "container")}</p>
            <span className="mt-2 inline-flex rounded-full bg-white px-3 py-1 text-xs font-bold text-[#173D26]">{pct >= 100 ? "All done" : completed > 0 ? "On track" : "Ready when you are"}</span>
          </div>
        </section>

        <section className="lg:col-start-2 lg:row-span-6 lg:row-start-1">
          <div className="mb-3 flex items-center justify-between gap-3 print:hidden">
            <p className="eyebrow">The workflow</p>
            <div className="inline-flex rounded-full border border-[#2A5F3A]/15 bg-white p-1 text-sm font-semibold">
              {(["timeline", "stations"] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)} className={`rounded-full px-4 py-1.5 capitalize transition-colors ${mode === m ? "bg-[#2A5F3A] text-white" : "text-[#173D26]"}`}>{m === "stations" ? "By station" : "Timeline"}</button>
              ))}
            </div>
          </div>
          {mode === "timeline" ? (
            <ol className="relative rounded-3xl border border-[#2A5F3A]/10 bg-white p-4 shadow-[0_10px_30px_rgba(42,95,58,.06)] sm:p-5">
              {p.tasks.map((t, i) => {
                const on = done.has(t.id);
                return (
                  <li key={t.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < p.tasks.length - 1 && <span className="absolute -bottom-4 left-[52px] top-6 w-0.5 bg-[#2A5F3A]/35" aria-hidden="true" />}
                    <span className="w-11 flex-none pt-0.5 text-right text-xs font-bold text-[#41584A]">+{fmt(t.start ?? 0)}</span>
                    <button onClick={() => toggle(t.id)} className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-label={on ? `Mark ${t.title} not done` : `Mark ${t.title} done`}>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm font-bold text-[#173D26] ${on ? "opacity-50 line-through" : ""}`}>{t.title}</span>
                        <span className="mt-0.5 line-clamp-2 block text-xs text-[#41584A]">{t.detail}</span>
                        {(t.active > 0 || t.passive > 0) && <span className="mt-1 block text-[11px] font-semibold text-[#2A5F3A]">{[t.active > 0 ? `${t.active}m hands-on` : "", t.passive > 0 ? `${t.passive}m unattended` : ""].filter(Boolean).join(" · ")}</span>}
                        {t.amounts.length > 0 && <span className="mt-1.5 flex flex-wrap gap-1">{t.amounts.map((a) => <span key={a} className="rounded-full border border-[#2A5F3A]/20 bg-[#EAF2E4] px-2.5 py-1 text-xs font-bold text-[#173D26]">{a}</span>)}</span>}
                        {t.recipes.length > 1 && <span className="mt-1.5 block text-xs font-semibold text-[#2A5F3A]">For: {t.recipes.join(" · ")}</span>}
                      </span>
                      <span className={`mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border-2 ${on ? "border-[#2A5F3A] bg-[#2A5F3A] text-white" : "border-[#2A5F3A]/35 bg-white"}`}>{on && <Check className="h-4 w-4" />}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="space-y-6">
              {STATIONS.map((s, i) => {
                const ts = p.tasks.filter((t) => t.station === s.id);
                if (!ts.length) return null;
                return (
                  <section key={s.id}>
                    <div className="mb-3 flex items-baseline gap-3 border-b border-[#2A5F3A]/15 pb-2">
                      <span className="font-display text-2xl font-extrabold text-[#2A5F3A]">{String(i + 1).padStart(2, "0")}</span>
                      <div><h2 className="font-display text-lg font-bold text-[#173D26]">{s.label}</h2><p className="text-xs text-[#41584A]">{s.blurb}</p></div>
                    </div>
                    <ul className="space-y-2.5">{ts.map((t) => <TaskRow key={t.id} t={t} on={done.has(t.id)} onToggle={() => toggle(t.id)} />)}</ul>
                  </section>
                );
              })}
            </div>
          )}
        </section>

        {/* Freezer Plan */}
        <section className="rounded-3xl bg-[#EAF2E4] p-5 lg:col-start-1 lg:row-start-2">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-display text-lg font-bold text-[#173D26]"><Snowflake className="h-5 w-5 text-[#2A5F3A]" /> Freezer Plan</p>
            <Link to="/prep-app/planner" className="text-xs font-bold text-[#2A5F3A]">Edit ›</Link>
          </div>
          {freezer.length > 0 ? (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {freezer.slice(0, 3).map((s) => {
                const img = imageFor(s.recipe);
                const portions = portionsFor(s.recipe);
                return (
                  <div key={s.recipe} className="min-w-0">
                    <PrepImage src={img} alt={s.recipe} className="aspect-[4/3] w-full rounded-2xl object-cover" />
                    <p className="mt-1.5 truncate text-xs font-bold text-[#173D26]">{s.recipe}</p>
                    <p className="text-[11px] text-[#41584A]">{portions ? `${portions} portion${portions === 1 ? "" : "s"} · ` : ""}{s.eatBy}</p>
                  </div>
                );
              })}
            </div>
          ) : <p className="mt-3 text-sm font-medium text-[#41584A]">Nothing to freeze this week — everything keeps in the fridge.</p>}
          {freezer.length > 3 && <p className="mt-2 text-xs font-semibold text-[#2A5F3A]">+ {freezer.length - 3} more in the freezer: {freezer.slice(3).map((s) => s.recipe).join(" · ")}</p>}
          {fridge.length > 0 && (
            <div className="mt-4 rounded-2xl bg-white/70 p-3">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#2A5F3A]"><Refrigerator className="h-4 w-4" /> Eat first (fridge)</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {fridge.map((s) => <li key={s.recipe} className="flex items-start justify-between gap-3"><span className="font-semibold text-[#173D26]">{s.recipe}</span><span className="flex-none text-xs font-bold text-[#2A5F3A]">{s.eatBy}</span></li>)}
              </ul>
            </div>
          )}
          <p className="mt-3 text-xs font-medium text-[#2A5F3A]">Label containers with the recipe name and date before chilling or freezing. Follow each recipe's shorter storage limit.</p>
        </section>

        <button onClick={() => setLive(true)} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2A5F3A] px-5 py-4 font-display text-base font-bold text-white shadow-[0_16px_40px_rgba(42,95,58,.25)] print:hidden lg:col-start-1 lg:row-start-3">
          {pct >= 100 ? "Review Prep Steps" : completed > 0 ? "Start Next Step" : "Start Prep"} <ArrowRight className="h-5 w-5" />
        </button>

      {/* Compact summary stats — fills the left column beside the timeline on desktop */}
      <section className="rounded-3xl border border-[#2A5F3A]/10 bg-white p-4 shadow-[0_10px_30px_rgba(42,95,58,.06)] lg:col-start-1">
        <div className="grid grid-cols-4 gap-2 text-center">
          <Stat icon={Clock} label="Total time" value={fmt(p.stats.totalMinutes)} />
          <Stat icon={Hand} label="Hands-on" value={fmt(p.stats.activeMinutes)} />
          <Stat icon={Package} label="Containers" value={String(p.stats.containers)} />
          <Stat icon={Layers} label="Meals covered" value={String(p.stats.meals)} />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EAF2E4]"><div className="h-full rounded-full bg-[#2A5F3A] transition-all duration-500" style={{ width: `${pct}%` }} /></div>
          <span className="flex-none text-xs font-bold text-[#2A5F3A]">{pct}% · {completed}/{p.tasks.length} steps</span>
          <button onClick={() => window.print()} className="flex flex-none items-center gap-1.5 rounded-full border border-[#2A5F3A]/25 px-3 py-1.5 text-xs font-bold text-[#173D26] print:hidden"><Printer className="h-3.5 w-3.5" /> Print</button>
        </div>
      </section>

      {p.shared.length > 0 && (
        <section className="lg:col-start-1">
          <p className="eyebrow">Prep once, eat many times</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {p.shared.map((c) => (
              <div key={c.name} className="rounded-3xl border border-[#2A5F3A]/10 bg-white p-4">
                <div className="flex items-baseline justify-between"><span className="font-display text-lg font-bold text-[#173D26]">{c.name}</span><span className="text-xs font-bold text-[#2A5F3A]">{plural(c.recipes.length, "meal")}</span></div>
                <p className="mt-1 text-sm text-[#41584A]">{c.recipes.join(" · ")}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Equipment + storage */}
      <div className="grid items-start gap-4 md:grid-cols-2 lg:col-start-1 lg:grid-cols-1 xl:grid-cols-2">
        <section className="rounded-3xl border border-[#2A5F3A]/10 bg-white p-5">
          <p className="eyebrow">Before you start</p>
          <ul className="mt-3 space-y-2 text-sm text-[#173D26]">{p.equipment.map((e) => <li key={e} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-[#2A5F3A]" />{e}</li>)}</ul>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <span className="rounded-2xl bg-[#EAF2E4] px-2 py-2.5"><span className="block font-display text-lg font-bold leading-none text-[#173D26]">{p.stats.containers}</span><span className="text-[10px] font-bold uppercase tracking-wide text-[#41584A]">containers</span></span>
            <span className="rounded-2xl bg-[#FAF6EE] px-2 py-2.5"><span className="block font-display text-lg font-bold leading-none text-[#173D26]">{servings}</span><span className="text-[10px] font-bold uppercase tracking-wide text-[#41584A]">servings</span></span>
            <span className="rounded-2xl bg-[#FAF6EE] px-2 py-2.5"><span className="block font-display text-lg font-bold leading-none text-[#173D26]">{p.batches.length}</span><span className="text-[10px] font-bold uppercase tracking-wide text-[#41584A]">recipes</span></span>
          </div>
          <p className="mt-3 rounded-2xl bg-[#FAF6EE] p-3 text-xs font-medium text-[#41584A]">Set out containers and labels first, wash produce, then start the timeline — shared ingredients are cooked once for every recipe that needs them.</p>
        </section>
        <section className="rounded-3xl border border-[#2A5F3A]/10 bg-white p-5">
          <p className="eyebrow">Storage roadmap</p>
          <ul className="mt-3 divide-y divide-[#2A5F3A]/8 text-sm">
            {p.storage.map((s) => (
              <li key={s.recipe} className="flex items-start gap-3 py-2">
                {s.where === "freezer" ? <Snowflake className="mt-0.5 h-4 w-4 flex-none text-[#2A5F3A]" /> : <Refrigerator className="mt-0.5 h-4 w-4 flex-none text-[#2A5F3A]" />}
                <div className="min-w-0"><p className="font-semibold text-[#173D26]">{s.recipe}</p><p className="text-xs font-semibold text-[#2A5F3A]">{s.where === "freezer" ? "Freezer" : "Fridge"} · {s.eatBy}</p></div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="px-1 py-1">
      <Icon className="mx-auto h-4 w-4 text-[#2A5F3A]" />
      <p className="mt-1 font-display text-xl font-extrabold text-[#173D26]">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-[#41584A]">{label}</p>
    </div>
  );
}

function TaskRow({ t, on, onToggle }: { t: PrepTask; on: boolean; onToggle: () => void }) {
  return (
    <li className="list-none">
      <button onClick={onToggle} className={`flex w-full items-start gap-4 rounded-3xl border border-[#2A5F3A]/10 bg-white p-4 text-left transition-all hover:border-[#2A5F3A]/40 ${on ? "opacity-55" : "shadow-sm"}`}>
        <span className={`mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full border-2 transition-colors ${on ? "border-[#2A5F3A] bg-[#2A5F3A] text-white" : "border-[#2A5F3A]/30"}`}>{on && <Check className="h-4 w-4" />}</span>
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold text-[#173D26] ${on ? "line-through" : ""}`}>{t.title}</span>
          <span className="mt-1 flex flex-wrap gap-1.5">
            {t.active > 0 && <span className="rounded-full bg-[#EAF2E4] px-2 py-0.5 text-[11px] font-semibold text-[#173D26]">{t.active}m hands-on</span>}
            {t.passive > 0 && <span className="rounded-full border border-[#2A5F3A]/30 px-2 py-0.5 text-[11px] font-semibold text-[#173D26]">{t.passive}m unattended</span>}
          </span>
          <span className="mt-2 block text-sm text-[#41584A]">{t.detail}</span>
          {t.amounts.length > 0 && <span className="mt-2 flex flex-wrap gap-1">{t.amounts.map((a) => <span key={a} className="rounded-full bg-[#FAF6EE] px-2 py-0.5 text-[11px] font-semibold text-[#173D26]">{a}</span>)}</span>}
          {t.recipes.length > 1 && <span className="mt-2 block text-xs text-[#41584A]">For: {t.recipes.join(" · ")}</span>}
        </span>
      </button>
    </li>
  );
}

function KitchenPrintSheet({ tasks, storage, title }: { tasks: PrepTask[]; storage: { recipe: string; where: string; eatBy: string }[]; title: string }) {
  const [mount, setMount] = useState<HTMLElement | null>(null);
  useEffect(() => setMount(document.body), []);
  if (!mount) return null;
  return createPortal(
    <div className="print-sheet fridge-sheet" aria-hidden="true">
      <h1>Planted &amp; Simple</h1>
      <p className="ps-desc">{title}</p>
      {STATIONS.map((s) => { const ts = tasks.filter((t) => t.station === s.id); return ts.length ? (
        <section key={s.id} style={{ marginTop: "10pt" }}><h2>{s.label}</h2><ul className="ps-ing">{ts.map((t) => <li key={t.id}><span className="ps-box" /><div><strong>{t.title}</strong>{t.amounts.length ? ` — ${t.amounts.join(", ")}` : ""}</div></li>)}</ul></section>
      ) : null; })}
      <section style={{ marginTop: "10pt" }}><h2>Storage</h2><ul className="ps-ing">{storage.map((x) => <li key={x.recipe}><span className="ps-box" />{x.recipe} — {x.where === "freezer" ? "Freezer" : "Fridge"} · {x.eatBy}</li>)}</ul></section>
      <footer className="ps-foot">PlantedAndSimple · Meal Prep System</footer>
    </div>, mount);
}
