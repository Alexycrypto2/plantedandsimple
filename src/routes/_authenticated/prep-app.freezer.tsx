import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Snowflake, X } from "lucide-react";
import { Empty, PageHeader } from "@/prep-kit/components/AppShell";
import { CARD, EYEBROW, LibraryTabs } from "@/prep-kit/components/ProfileKit";
import { PrepImage } from "@/prep-kit/components/PrepImage";
import { useCurrentPlan, useProfile, useUser } from "@/prep-kit/lib/data";
import { buildPrepPlan } from "@/prep-kit/lib/prep";
import { RECIPE_BY_ID } from "@/prep-kit/data/content";

export const Route = createFileRoute("/_authenticated/prep-app/freezer")({
  head: () => ({ meta: [{ title: "Freezer — Planted & Simple" }, { name: "description", content: "What you have stored, ready to thaw." }] }),
  component: Freezer,
});

interface ManualItem { name: string; note: string }

function Freezer() {
  const plan = useCurrentPlan();
  const profile = useProfile();
  const user = useUser();
  const [manual, setManual] = useState<ManualItem[]>([]);
  const [text, setText] = useState("");
  const storageKey = user.data?.id ? `prep-freezer-${user.data.id}` : null;

  useEffect(() => {
    if (!storageKey) return;
    try { setManual(JSON.parse(localStorage.getItem(storageKey) ?? "[]") as ManualItem[]); } catch { setManual([]); }
  }, [storageKey]);

  function persist(next: ManualItem[]) {
    setManual(next);
    try { if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* device full */ }
  }
  function add() {
    const [name, ...rest] = text.split("·").map((x) => x.trim()).filter(Boolean);
    if (!name) return;
    persist([...manual, { name, note: rest.join(" · ") }]);
    setText("");
  }

  const planned = useMemo(() => {
    if (!plan.data) return [];
    const p = buildPrepPlan(plan.data.slots, profile.data?.servings ?? 1);
    return p.storage.filter((s) => s.where === "freezer").map((s) => ({
      ...s,
      image: p.batches.find((b) => b.recipe.title === s.recipe)?.recipe.image
        ?? Object.values(RECIPE_BY_ID).find((r) => r.title === s.recipe)?.image,
      portions: p.batches.find((b) => b.recipe.title === s.recipe)?.meals,
    }));
  }, [plan.data, profile.data?.servings]);

  const total = planned.length + manual.length;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="My Library" title="Freezer" />
      <LibraryTabs active="/prep-app/freezer" />
      <p className="-mt-2 mb-6 text-sm text-[#41584A]">
        {total ? `${total} item${total === 1 ? "" : "s"} stored, ready to thaw the night before.` : "Portions you freeze will live here, ready to thaw."}
      </p>

      {planned.length > 0 && (
        <>
          <p className={`${EYEBROW} mb-2 px-1`}>From This Week's Plan</p>
          <ul className="mb-7 grid gap-3 lg:grid-cols-2">
            {planned.map((s) => (
              <li key={s.recipe} className={`${CARD} flex items-center gap-3 p-3`}>
                <PrepImage src={s.image} alt={s.recipe} className="h-20 w-24 flex-none rounded-2xl object-cover" />
                <span className="min-w-0">
                  <span className="block font-display text-lg font-bold leading-snug text-[#173D26]">{s.recipe}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs font-bold text-[#2A5F3A]">
                    <Snowflake className="h-3.5 w-3.5" /> {s.eatBy}{s.portions ? ` · ${s.portions} portion${s.portions === 1 ? "" : "s"}` : ""}
                  </span>
                  {s.note && <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-[#41584A]">{s.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className={`${EYEBROW} mb-2 px-1`}>Also In Your Freezer</p>
      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="mb-4 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add an item, e.g. Vegetable soup · 2 portions"
          className="h-11 min-w-0 flex-1 rounded-full border border-[#2A5F3A]/15 bg-white px-4 text-sm font-semibold text-[#173D26] shadow-[0_4px_16px_rgba(42,95,58,.06)] outline-none focus:border-[#2A5F3A]" />
        <button type="submit" className="flex-none rounded-full bg-[#2A5F3A] px-5 text-sm font-extrabold text-white shadow">Add</button>
      </form>

      {manual.length ? (
        <ul className={`${CARD} divide-y divide-[#2A5F3A]/8`}>
          {manual.map((m, i) => (
            <li key={`${m.name}-${i}`} className="flex items-center gap-3 px-4 py-3.5">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-[#EAF2E4] text-[#2A5F3A]"><Snowflake className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-[#173D26]">{m.name}</span>
                {m.note && <span className="block truncate text-xs text-[#41584A]">{m.note}</span>}
              </span>
              <button type="button" aria-label={`Remove ${m.name}`} onClick={() => persist(manual.filter((_, j) => j !== i))}
                className="grid h-8 w-8 flex-none place-items-center rounded-full text-[#41584A] hover:bg-[#FAF6EE]"><X className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      ) : planned.length === 0 ? (
        <Empty title="Nothing in the freezer yet">
          <p>When a week's plan has freezer portions they will show here. You can also add anything you have stored above.</p>
          <Link to="/prep-app/planner" className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#2A5F3A] px-5 py-2.5 font-semibold text-white">
            <Snowflake className="h-4 w-4" /> Plan a week
          </Link>
        </Empty>
      ) : (
        <p className="text-sm text-[#41584A]">Nothing added by hand yet — add soups, berries or leftovers above. Saved on this device.</p>
      )}
      {manual.length > 0 && <p className="mt-3 text-xs text-[#41584A]">Hand-added items are saved on this device.</p>}
    </div>
  );
}
