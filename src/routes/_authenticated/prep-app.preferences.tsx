import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Clock, Leaf, Minus, Package, Plus, ShieldAlert, Users, Wheat, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useUpdateProfile, useUser } from "@/prep-kit/lib/data";
import { readBudget, saveBudget } from "@/prep-kit/lib/budget";
import { CARD, EYEBROW, GREEN_BTN, SubHeader, Toggle } from "@/prep-kit/components/ProfileKit";
import { GOALS } from "./prep-app.onboarding";

export const Route = createFileRoute("/_authenticated/prep-app/preferences")({
  head: () => ({ meta: [{ title: "Preferences — Planted & Simple" }, { name: "description", content: "Dietary, budget and prep day." }] }),
  component: PreferencesPage,
});

const ALLERGENS = ["peanuts", "tree nuts", "soy", "gluten", "sesame"];
const PREP_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const PROTEIN_PRESETS = [80, 100, 120, 140];
const BUDGET_LEVELS = [{ v: "tight", l: "Tight" }, { v: "moderate", l: "Moderate" }, { v: "flexible", l: "Flexible" }];
const COOKING = [
  { key: "seasonal", label: "Prefer seasonal ingredients", icon: Leaf },
  { key: "leftovers", label: "Include leftovers", icon: Package },
  { key: "under30", label: "Under 30 minutes", icon: Clock },
  { key: "onepot", label: "One-pot meals", icon: Users },
  { key: "family", label: "Family favourites first", icon: Wheat },
] as const;
type CookingKey = (typeof COOKING)[number]["key"];

function PreferencesPage() {
  const profile = useProfile();
  const user = useUser();
  const update = useUpdateProfile();
  const [f, setF] = useState({ goal: "high-protein", servings: 2, prep_day: "Sunday", budget: "moderate", protein_target: 100, allergies: [] as string[], dislikes: [] as string[] });
  const [skip, setSkip] = useState("");
  const [weekly, setWeekly] = useState<number>(() => readBudget() ?? 85);
  const [hasWeekly, setHasWeekly] = useState<boolean>(() => readBudget() !== null);
  const [cooking, setCooking] = useState<Record<CookingKey, boolean>>({ seasonal: true, leftovers: true, under30: true, onepot: false, family: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const p = profile.data;
    if (p) setF({ goal: p.goal ?? "high-protein", servings: p.servings, prep_day: p.prep_day ?? "Sunday", budget: p.budget ?? "moderate", protein_target: p.protein_target, allergies: p.allergies, dislikes: p.dislikes });
  }, [profile.data]);
  useEffect(() => {
    const meta = (user.data?.user_metadata ?? {}) as Record<string, unknown>;
    const saved = meta.prep_cooking as Partial<Record<CookingKey, boolean>> | undefined;
    if (saved) setCooking((c) => ({ ...c, ...saved }));
  }, [user.data]);

  const chip = (on: boolean) => `inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold capitalize transition ${on ? "border-[#2A5F3A] bg-[#2A5F3A] text-white shadow" : "border-[#2A5F3A]/20 bg-white text-[#41584A] hover:border-[#2A5F3A]/50"}`;

  function addSkip() {
    const items = skip.split(",").map((x) => x.trim().toLowerCase()).filter((x) => x && !f.dislikes.includes(x));
    if (items.length) setF({ ...f, dislikes: [...f.dislikes, ...items] });
    setSkip("");
  }

  async function save() {
    setSaving(true);
    try {
      const pending = skip.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
      await update.mutateAsync({ ...f, dislikes: Array.from(new Set([...f.dislikes, ...pending])), onboarded: true });
      setSkip("");
      if (hasWeekly) saveBudget(weekly);
      const { error } = await supabase.auth.updateUser({ data: { prep_cooking: cooking } });
      if (error) throw error;
      toast.success("Preferences saved");
    } catch { toast.error("Couldn't save. Try again."); }
    setSaving(false);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <SubHeader title="Preferences" onSave={save} saving={saving} />

      <p className={`${EYEBROW} mb-2 px-1`}>Dietary Preferences</p>
      <section className={`${CARD} p-4`}>
        <div className="flex flex-wrap gap-2">
          <span className={chip(true)}><Check className="h-3.5 w-3.5" /> Vegan</span>
          {ALLERGENS.map((a) => {
            const on = f.allergies.includes(a);
            return (
              <button key={a} type="button" aria-pressed={on} className={chip(on)}
                onClick={() => setF({ ...f, allergies: on ? f.allergies.filter((x) => x !== a) : [...f.allergies, a] })}>
                {on ? <ShieldAlert className="h-3.5 w-3.5" /> : null}{a}-free
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#41584A]">Every recipe here is vegan. Tap an allergen and recipes with it are always left out.</p>
        {f.dislikes.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {f.dislikes.map((d) => (
              <span key={d} className="inline-flex items-center gap-1 rounded-full bg-[#EAF2E4] px-3 py-1 text-sm font-semibold text-[#173D26]">
                skip {d}
                <button type="button" aria-label={`Stop skipping ${d}`} onClick={() => setF({ ...f, dislikes: f.dislikes.filter((x) => x !== d) })}><X className="h-3.5 w-3.5" /></button>
              </span>
            ))}
          </div>
        )}
        <div className="mt-3 flex gap-2">
          <input value={skip} onChange={(e) => setSkip(e.target.value)} placeholder="Ingredients you'd rather skip, e.g. mushrooms"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkip(); } }}
            className="h-11 min-w-0 flex-1 rounded-full border border-[#2A5F3A]/15 bg-white px-4 text-sm font-semibold text-[#173D26] outline-none focus:border-[#2A5F3A]" />
          <button type="button" onClick={addSkip} className="flex-none rounded-full border border-[#2A5F3A]/25 px-4 text-sm font-extrabold text-[#2A5F3A]">Add</button>
        </div>
      </section>

      <div className="mt-7 flex items-baseline justify-between px-1">
        <p className={EYEBROW}>Budget</p>
        <p className="font-display text-lg font-bold text-[#173D26]">${weekly} <span className="text-sm font-semibold text-[#41584A]">/ week</span></p>
      </div>
      <section className={`${CARD} p-4`}>
        <input type="range" min={40} max={200} step={5} value={weekly} aria-label="Weekly grocery budget"
          onChange={(e) => { setWeekly(Number(e.target.value)); setHasWeekly(true); }} className="w-full accent-[#2A5F3A]" />
        <div className="mt-1 flex justify-between text-xs font-semibold text-[#41584A]"><span>$40</span><span>$200</span></div>
        <p className="mt-2 text-center text-xs text-[#41584A]">{hasWeekly ? "Weekly grocery budget for meal planning" : "Slide to set your weekly grocery budget — nothing is judged against a budget you didn't set."}</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {BUDGET_LEVELS.map((b) => (
            <button key={b.v} type="button" aria-pressed={f.budget === b.v} onClick={() => setF({ ...f, budget: b.v })}
              className={`rounded-2xl border py-2.5 text-sm font-extrabold transition ${f.budget === b.v ? "border-[#2A5F3A] bg-[#2A5F3A] text-white" : "border-[#2A5F3A]/20 bg-white text-[#41584A]"}`}>{b.l}</button>
          ))}
        </div>
      </section>

      <p className={`${EYEBROW} mb-2 mt-7 px-1`}>Prep Day</p>
      <section className={`${CARD} p-4`}>
        <div className="grid grid-cols-7 gap-1.5">
          {PREP_DAYS.map((d) => (
            <button key={d} type="button" aria-pressed={f.prep_day === d} aria-label={d} onClick={() => setF({ ...f, prep_day: d })}
              className={`rounded-xl py-2.5 text-sm font-extrabold transition ${f.prep_day === d ? "bg-[#2A5F3A] text-white shadow" : "bg-[#FAF6EE] text-[#41584A] hover:bg-[#EAF2E4]"}`}>{d[0]}</button>
          ))}
        </div>
        <p className="mt-3 text-xs text-[#41584A]">We'll suggest recipes around your prep day ({f.prep_day}).</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-[#2A5F3A]/8 pt-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-[#173D26]">Cooking for</span>
            <button type="button" aria-label="Fewer people" onClick={() => setF({ ...f, servings: Math.max(1, f.servings - 1) })} className="grid h-9 w-9 place-items-center rounded-full border border-[#2A5F3A]/20 text-[#2A5F3A]"><Minus className="h-4 w-4" /></button>
            <span className="font-display text-2xl font-extrabold text-[#173D26]">{f.servings}</span>
            <button type="button" aria-label="More people" onClick={() => setF({ ...f, servings: Math.min(12, f.servings + 1) })} className="grid h-9 w-9 place-items-center rounded-full border border-[#2A5F3A]/20 text-[#2A5F3A]"><Plus className="h-4 w-4" /></button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-[#173D26]">Protein target</span>
            {PROTEIN_PRESETS.map((n) => (
              <button key={n} type="button" aria-pressed={f.protein_target === n} onClick={() => setF({ ...f, protein_target: n })}
                className={`rounded-full px-3 py-1.5 text-sm font-extrabold ${f.protein_target === n ? "bg-[#2A5F3A] text-white" : "bg-[#EAF2E4] text-[#41584A]"}`}>{n}g</button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#2A5F3A]/8 pt-4">
          {GOALS.map((g) => (
            <button key={g.v} type="button" aria-pressed={f.goal === g.v} onClick={() => setF({ ...f, goal: g.v })}
              className={`rounded-2xl border p-3 text-left transition ${f.goal === g.v ? "border-[#2A5F3A] bg-[#EAF2E4]/70 ring-1 ring-[#2A5F3A]" : "border-[#2A5F3A]/15 bg-white"}`}>
              <span className="flex items-center gap-2 text-sm font-extrabold text-[#173D26]"><g.e className="h-4 w-4 text-[#2A5F3A]" />{g.l}</span>
              <span className="mt-0.5 block text-xs leading-snug text-[#41584A]">{g.d}</span>
            </button>
          ))}
        </div>
      </section>

      <p className={`${EYEBROW} mb-2 mt-7 px-1`}>Cooking Preferences</p>
      <section className={`${CARD} divide-y divide-[#2A5F3A]/8`}>
        {COOKING.map((c) => (
          <div key={c.key} className="flex items-center gap-3 px-4 py-3.5">
            <c.icon className="h-5 w-5 flex-none text-[#A98A4F]" strokeWidth={1.9} />
            <span className="min-w-0 flex-1 text-sm font-bold text-[#173D26]">{c.label}</span>
            <Toggle on={cooking[c.key]} label={c.label} onChange={(v) => setCooking({ ...cooking, [c.key]: v })} />
          </div>
        ))}
      </section>

      <button type="button" onClick={save} disabled={saving} className={`${GREEN_BTN} mt-7`}>
        {saving ? "Saving…" : "Save preferences"}
      </button>
    </div>
  );
}
