import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ConfirmDelete } from "./ConfirmDelete";
import { ChefHat, Plus, Trash2, Save, X, Link2, Sparkles, Wand2, ArrowLeft, ExternalLink, Eye } from "lucide-react";
import {
  adminListEntity, adminSaveEntity, adminDeleteEntity,
  adminGetLinks, adminSetLinks, adminLinkableItems,
} from "@/lib/library/admin.functions";
import { generateStudioRecipe } from "@/lib/ai/recipe-studio.functions";
import { generateStudioImage } from "@/lib/ai/image-studio.functions";
import { adminListMedia, adminUploadMedia, adminAddMediaByUrl } from "@/lib/library/admin.functions";
import { EmptyState, PanelCard, SkeletonList } from "./AdminShell";
import { SeoDoctor } from "./SeoDoctor";
import { ConnectionsCard } from "./ConnectionsCard";
import { StepPhotosCard } from "./StepPhotosCard";
import { recipeToHtml } from "@/lib/content/seo-doctor";
import { btnCls, inputCls } from "./LibraryPanel";

type Recipe = any;

const DIFFICULTY = ["easy", "medium", "advanced"];
const STATUS = ["draft", "scheduled", "published"];

const blank = () => ({
  slug: "", title: "", subtitle: "", description: "",
  ingredientsText: "", instructionsText: "", nutritionText: "", tipsText: "",
  prep_minutes: 10, cook_minutes: 20, servings: "4", difficulty: "easy",
  tagsText: "", pinterest_description: "", seo_title: "", seo_description: "",
  status: "draft", is_featured: false, hero_image_id: null as string | null,
  calories: "", protein: "", carbs: "", fat: "", fiber: "",
});

const MACROS = [["calories", "Calories", ""], ["protein", "Protein", "g"], ["carbs", "Carbs", "g"], ["fat", "Fat", "g"], ["fiber", "Fiber", "g"]] as const;
const macroKey = (label: string) => {
  const l = label.toLowerCase();
  if (l.includes("calor")) return "calories";
  if (l.includes("protein")) return "protein";
  if (l.includes("carb")) return "carbs";
  if (l.includes("fib")) return "fiber";
  if (l.includes("fat") && !l.includes("saturated")) return "fat";
  return null;
};
/** Ingredients: "## Group" header lines followed by items. */
const ingredientsToText = (v: any): string =>
  Array.isArray(v) ? v.map((g) => (typeof g === "string" ? g : `## ${g?.group ?? "Ingredients"}\n${(g?.items ?? []).join("\n")}`)).join("\n") : "";
const textToIngredients = (t: string) => {
  const out: { group: string; items: string[] }[] = [];
  for (const l of lines(t)) {
    if (l.startsWith("## ")) out.push({ group: l.slice(3).trim() || "Ingredients", items: [] });
    else { if (!out.length) out.push({ group: "Ingredients", items: [] }); out[out.length - 1].items.push(l); }
  }
  return out.filter((g) => g.items.length);
};
const instructionsToText = (v: any): string =>
  Array.isArray(v) ? v.map((s) => (typeof s === "string" ? s : s?.title ? `${s.title} :: ${s.body ?? ""}` : s?.body ?? "")).join("\n") : "";
const textToInstructions = (t: string) => lines(t).map((l) => {
  const clean = l.replace(/^\s*(step\s*)?\d+[.):-]\s*/i, "");
  const [a, ...b] = clean.split(" :: ");
  return b.length ? { title: a.trim(), body: b.join(" :: ").trim() } : { title: "", body: clean };
});
const toFile64 = (f: File) => new Promise<string>((res, rej) => {
  const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] ?? ""); r.onerror = rej; r.readAsDataURL(f);
});

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const toText = (v: any): string =>
  Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : x?.label ? `${x.label}: ${x.value}` : JSON.stringify(x))).join("\n") : "";

/* ---------------------------- AI recipe creator ---------------------------- */

const STAGES = [
  "Reading your brief…",
  "Developing the recipe…",
  "Balancing quantities & timings…",
  "Calculating nutrition…",
  "Shooting the food photography…",
  "Writing SEO & Pinterest copy…",
];

type RecipeQueueItem = { title: string; status: "waiting" | "working" | "done" | "saved" | "failed"; note?: string };

function AiRecipeWorkspace({ onClose, onDone, initialIdea = "", existingRows = [] }: { onClose: () => void; onDone: () => void; initialIdea?: string; existingRows?: Recipe[] }) {
  const [brief, setBrief] = useState({
    idea: initialIdea, cuisine: "", diet: "plant-based / vegan", mealType: "Auto-detect",
    difficulty: "Auto-detect", servings: "", maxMinutes: 0, withImages: true,
  });
  const [queueText, setQueueText] = useState(initialIdea);
  const [queue, setQueue] = useState<RecipeQueueItem[]>([]);
  const [restored, setRestored] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ps_ai_recipe_workspace_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.brief) {
          const savedBrief = parsed.brief;
          setBrief((current) => ({
            ...current,
            ...savedBrief,
            mealType: String(savedBrief.mealType ?? "").toLowerCase() === "dinner" ? "Auto-detect" : savedBrief.mealType ?? current.mealType,
            difficulty: String(savedBrief.difficulty ?? "").toLowerCase() === "easy" ? "Auto-detect" : savedBrief.difficulty ?? current.difficulty,
            servings: String(savedBrief.servings ?? "") === "4" ? "" : String(savedBrief.servings ?? ""),
            maxMinutes: Number(savedBrief.maxMinutes ?? 0) === 45 ? 0 : Number(savedBrief.maxMinutes ?? current.maxMinutes),
          }));
        }
        if (typeof parsed?.queueText === "string") setQueueText(initialIdea.trim() || parsed.queueText);
      }
    } catch { /* ignore malformed local drafts */ }
    if (initialIdea.trim()) setQueueText(initialIdea.trim());
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try { window.localStorage.setItem("ps_ai_recipe_workspace_v1", JSON.stringify({ brief, queueText })); } catch { /* storage may be unavailable */ }
  }, [brief, queueText, restored]);

  useEffect(() => {
    if (!busy) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [busy]);

  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 6500);
    return () => clearInterval(id);
  }, [busy]);

  const go = async () => {
    const ideas = Array.from(new Set(queueText.split("\n").map((title) => title.trim()).filter(Boolean))).slice(0, 20);
    if (!ideas.length) return;
    if (busy) return;
    const { parseRecipeQueueLine } = await import("@/lib/ai/bulk-briefs");
    const recipeBriefs = ideas.map((line) => parseRecipeQueueLine(line, brief));
    const existingIds = new Set(existingRows.map((row) => row.id));
    setQueue(recipeBriefs.map(({ idea }) => ({ title: idea, status: "waiting" })));
    setBusy(true); setStage(0); setResult(null);
    try {
      for (let index = 0; index < ideas.length; index += 1) {
        const recipeBrief = recipeBriefs[index];
        if (!recipeBrief) continue;
        const title = recipeBrief.idea;
        setQueue((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, status: "working", note: undefined } : item));
        try {
          const res: any = await generateStudioRecipe({ data: { ...brief, ...recipeBrief } });
          setResult(res);
          setQueue((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, status: "done", note: "Draft saved with its generated photos." } : item));
        } catch (e) {
          let partialTitle: string | null = null;
          try {
            const refreshed = await adminListEntity({ data: { entity: "recipes" } }) as Recipe[];
            const partial = refreshed.find((row) => String(row.title ?? "").trim().toLowerCase() === title.toLowerCase() && !existingIds.has(row.id));
            if (partial) partialTitle = String(partial.title);
          } catch { /* keep the original generation error */ }
          setQueue((items) => items.map((item, itemIndex) => itemIndex === index ? {
            ...item,
            status: partialTitle ? "saved" : "failed",
            note: partialTitle ? "Draft was saved; its photos may be incomplete. Review it in Recipes." : e instanceof Error ? e.message : "Generation failed.",
          } : item));
        }
      }
      onDone();
    } finally {
      setBusy(false);
    }
  };

  const workspace = (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-cream">
      <div className="min-h-[100dvh] w-full bg-cream">
        <header className="sticky top-0 z-10 border-b border-forest/10 bg-white/95 px-4 py-4 backdrop-blur sm:px-8">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-forest text-cream"><Sparkles className="size-5" /></span>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-sage">Admin recipe workspace</p>
                <h2 className="font-display text-xl italic text-forest-deep sm:text-2xl">AI Recipe Developer</h2>
              </div>
            </div>
            <button type="button" onClick={onClose} disabled={busy} className="inline-flex items-center gap-2 rounded-xl border border-forest/15 px-3 py-2 text-xs font-semibold text-forest hover:bg-forest/5 disabled:opacity-50" title={busy ? "Wait for the queue to finish" : "Back to recipes"}>
              <ArrowLeft className="size-4" /> Back to recipes
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-8 sm:py-8">
          <div>
            <p className="text-sm text-charcoal/65">Write one recipe or paste a list of titles. Each one is saved as a draft before its photos are generated.</p>
          </div>
          <section className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-4">
              <label htmlFor="recipe-queue" className="text-sm font-semibold text-forest-deep">Recipe title or titles</label>
              <textarea
                id="recipe-queue"
                className={`${inputCls} mt-2`}
                rows={Math.min(7, Math.max(3, queueText.split("\n").length))}
                placeholder="One recipe title per line"
                value={queueText}
                onChange={(e) => setQueueText(e.target.value)}
              />
                <p className="mt-1 text-[11px] text-charcoal/50">Up to 20 titles. Auto-detects course, servings, time, and difficulty. Optional: Title | Course | Servings | Minutes | Difficulty · {queueText.split("\n").filter((line) => line.trim()).length} entered</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className={inputCls} placeholder="Cuisine (optional)" value={brief.cuisine} onChange={(e) => setBrief({ ...brief, cuisine: e.target.value })} />
              <input className={inputCls} placeholder="Diet" value={brief.diet} onChange={(e) => setBrief({ ...brief, diet: e.target.value })} />
              <select className={inputCls} value={brief.mealType} onChange={(e) => setBrief({ ...brief, mealType: e.target.value })}>
                <option value="Auto-detect">Auto-detect for each title</option>
                {["Breakfast", "Lunch", "Dinner", "Snack", "Appetizer", "Side", "Dessert", "Drink"].map((m) => <option key={m}>{m}</option>)}
              </select>
              <select className={inputCls} value={brief.difficulty} onChange={(e) => setBrief({ ...brief, difficulty: e.target.value })}>
                <option value="Auto-detect">Auto-detect for each title</option>
                {DIFFICULTY.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <input className={inputCls} placeholder="Servings (auto-detected)" value={brief.servings} onChange={(e) => setBrief({ ...brief, servings: e.target.value })} />
              <label className="flex items-center gap-2 text-xs font-semibold text-charcoal/60">
                Max total minutes
                <input className={inputCls} type="number" placeholder="Auto" value={brief.maxMinutes || ""} onChange={(e) => setBrief({ ...brief, maxMinutes: Number(e.target.value) })} />
              </label>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm text-charcoal/70">
              <input type="checkbox" checked={brief.withImages} onChange={(e) => setBrief({ ...brief, withImages: e.target.checked })} />
              Shoot the photos too (finished dish + ingredient flat-lay)
            </label>
            <button type="button" onClick={go} disabled={busy || !queueText.trim()} className={`${btnCls} mt-5`}>
              <Wand2 className="size-3.5" /> {busy ? `Creating ${queue.find((item) => item.status === "working")?.title ?? "recipes"}…` : queueText.split("\n").filter((line) => line.trim()).length > 1 ? `Start queue (${Math.min(20, queueText.split("\n").filter((line) => line.trim()).length)})` : "Create the recipe"}
            </button>
          </section>

          {busy && (
            <section className="rounded-2xl border border-forest/10 bg-white p-5">
              <p className="text-sm font-semibold text-forest-deep">{STAGES[stage]}</p>
              <p className="mt-1 text-xs text-charcoal/55">Keep this page open while the current recipe finishes. Your brief is saved on this device.</p>
            </section>
          )}

          {queue.length > 0 && (
            <section aria-live="polite" className="rounded-2xl border border-forest/10 bg-white p-5">
              <h3 className="font-semibold text-forest-deep">Generation queue</h3>
              <ul className="mt-3 space-y-2">
                {queue.map((item, index) => (
                  <li key={`${item.title}-${index}`} className="flex flex-col gap-1 border-t border-forest/10 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-medium text-charcoal">{index + 1}. {item.title}</span>
                    <span className={`text-xs ${item.status === "failed" ? "text-destructive" : item.status === "done" || item.status === "saved" ? "text-forest" : "text-charcoal/55"}`}>
                      {item.status === "working" ? "In progress" : item.status === "done" ? "Draft saved" : item.status === "saved" ? "Saved; review photos" : item.status === "failed" ? "Could not generate" : "Waiting"}{item.note ? ` · ${item.note}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {result?.hero_url && <img src={result.hero_url} alt={result.title} className="max-h-96 w-full rounded-2xl object-cover" />}
        </main>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(workspace, document.body) : workspace;
}

export function RecipesSection() {
  const [rows, setRows] = useState<Recipe[] | null>(null);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState(blank());
  const [links, setLinks] = useState<{ type: string; id: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiSeed, setAiSeed] = useState("");

  const openAi = () => {
    setAiOpen(true);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "recipes");
    url.searchParams.set("writer", "recipe");
    window.history.replaceState(window.history.state, "", url.toString());
  };
  const closeAi = () => {
    setAiOpen(false);
    setAiSeed("");
    const url = new URL(window.location.href);
    url.searchParams.delete("writer");
    window.history.replaceState(window.history.state, "", url.toString());
  };

  // A topic handed over from the Research Engine opens the AI recipe writer pre-filled.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("writer") === "recipe") setAiOpen(true);
    const raw = sessionStorage.getItem("ps_ai_recipe_seed");
    if (!raw) return;
    sessionStorage.removeItem("ps_ai_recipe_seed");
    try {
      const seed = JSON.parse(raw);
      setAiSeed([seed.topic, seed.keywords].filter(Boolean).join(" — ").slice(0, 240));
      openAi();
    } catch { /* ignore malformed handoff */ }
  }, []);

  const load = () => adminListEntity({ data: { entity: "recipes" } }).then((r) => setRows(r as Recipe[]));
  useEffect(() => { load(); }, []);

  const syncUrl = (id: string | null) => {
    if (typeof window === "undefined") return;
    const u = new URL(window.location.href);
    if (id) u.searchParams.set("edit", id);
    else u.searchParams.delete("edit");
    window.history.replaceState({}, "", u.toString());
  };

  const [stepImages, setStepImages] = useState<(string | null)[]>([]);
  // Draft safety: loaded snapshot + local autosave + shrink guard on save.
  const loadedRef = useRef<{ ingredients: number; steps: number } | null>(null);
  const [restoreForm, setRestoreForm] = useState<any>(null);
  useEffect(() => {
    if (!editing) return;
    const key = `ps_recipe_autosave_${editing}`;
    const timer = window.setTimeout(() => {
      try { window.localStorage.setItem(key, JSON.stringify({ at: Date.now(), form, stepImages })); } catch { /* ignore */ }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [editing, form, stepImages]);
  const openNew = () => { loadedRef.current = { ingredients: 0, steps: 0 }; setRestoreForm(null); setForm(blank()); setLinks([]); setStepImages([]); setEditing("new"); syncUrl("new"); };
  const [showPreview, setShowPreview] = useState(false);
  const loadedJsonRef = useRef<string | null>(null);
  useEffect(() => {
    if (editing) loadedJsonRef.current = JSON.stringify({ form, stepImages });
    // Capture the as-opened snapshot only when a different recipe opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);
  const recipeDirty = !!editing && loadedJsonRef.current !== null &&
    JSON.stringify({ form, stepImages }) !== loadedJsonRef.current;
  useEffect(() => {
    if (!recipeDirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [recipeDirty]);
  const closeEdit = (force = false) => {
    if (!force && recipeDirty && !window.confirm("You have unsaved changes. Leave without saving? (An autosaved draft stays on this device.)")) return;
    setShowPreview(false);
    setEditing(null);
    syncUrl(null);
  };

  const openEdit = async (r: Recipe) => {
    setForm({ ...blank(),
      slug: r.slug ?? "", title: r.title ?? "", subtitle: r.subtitle ?? "", description: r.description ?? "",
      ingredientsText: ingredientsToText(r.ingredients), instructionsText: instructionsToText(r.instructions),
      nutritionText: toText((r.nutrition ?? []).filter((n: any) => !macroKey(n?.label ?? ""))), tipsText: toText(r.tips),
      ...Object.fromEntries(MACROS.map(([k]) => [k, String((r.nutrition ?? []).find((n: any) => macroKey(n?.label ?? "") === k)?.value ?? "").replace(/[^\d.]/g, "")])),
      hero_image_id: r.hero_image_id ?? null,
      prep_minutes: r.prep_minutes ?? 0, cook_minutes: r.cook_minutes ?? 0,
      servings: r.servings ?? "", difficulty: r.difficulty ?? "easy",
      tagsText: (r.tags ?? []).join(", "), pinterest_description: r.pinterest_description ?? "",
      seo_title: r.seo_title ?? "", seo_description: r.seo_description ?? "",
      status: r.status ?? "draft", is_featured: !!r.is_featured,
    });
    setStepImages(Array.isArray(r.instructions) ? r.instructions.map((s: any) => (typeof s?.image_url === "string" ? s.image_url : null)) : []);
    loadedRef.current = { ingredients: lines(ingredientsToText(r.ingredients)).length, steps: Array.isArray(r.instructions) ? r.instructions.length : 0 };
    try {
      const raw = window.localStorage.getItem(`ps_recipe_autosave_${r.id}`);
      const parsed = raw ? JSON.parse(raw) : null;
      setRestoreForm(parsed?.form && parsed.form.title === (r.title ?? "") ? parsed : null);
    } catch { setRestoreForm(null); }
    setEditing(r.id);
    syncUrl(r.id);
    const l = await adminGetLinks({ data: { contentType: "recipe", contentId: r.id } });
    setLinks((l as any).relations ?? []);
  };

  useEffect(() => {
    if (!rows || editing !== null || typeof window === "undefined") return;
    const editParam = new URLSearchParams(window.location.search).get("edit");
    if (!editParam) return;
    if (editParam === "new") { openNew(); return; }
    const match = rows.find((r) => r.id === editParam);
    if (match) void openEdit(match);
  }, [rows]);

  const save = async () => {
    if (!form.title.trim()) return;
    const loaded = loadedRef.current;
    const nowSteps = lines(form.instructionsText).length;
    const nowIngredients = lines(form.ingredientsText).length;
    if (loaded && ((loaded.steps >= 4 && nowSteps < loaded.steps / 2) || (loaded.ingredients >= 6 && nowIngredients < loaded.ingredients / 2))) {
      const ok = window.confirm(
        `This recipe loaded with ${loaded.ingredients} ingredient lines and ${loaded.steps} steps, but now has ${nowIngredients} and ${nowSteps}. Saving would remove more than half. Save anyway?`,
      );
      if (!ok) return;
    }
    setBusy(true);
    try {
      const values = {
        slug: form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        title: form.title,
        subtitle: form.subtitle || null,
        description: form.description,
        ingredients: textToIngredients(form.ingredientsText),
        instructions: textToInstructions(form.instructionsText).map((s, i) => (stepImages[i] ? { ...s, image_url: stepImages[i] } : s)),
        nutrition: [
          ...MACROS.filter(([k]) => String((form as any)[k]).trim()).map(([k, label, unit]) => ({ label, value: `${String((form as any)[k]).trim()}${unit}` })),
          ...lines(form.nutritionText).map((l) => {
            const [label, ...rest] = l.split(":");
            return { label: (label ?? "").trim(), value: rest.join(":").trim() };
          }),
        ],
        tips: lines(form.tipsText).map((t) => t.replace(/^[-•*]\s*/, "")),
        hero_image_id: form.hero_image_id,
        prep_minutes: Number(form.prep_minutes) || 0,
        cook_minutes: Number(form.cook_minutes) || 0,
        servings: form.servings,
        difficulty: form.difficulty,
        tags: form.tagsText.split(",").map((t) => t.trim()).filter(Boolean),
        pinterest_description: form.pinterest_description || null,
        seo_title: form.seo_title || null,
        seo_description: form.seo_description || null,
        status: form.status,
        is_featured: form.is_featured,
      };
      const row: any = await adminSaveEntity({
        data: { entity: "recipes", id: editing === "new" ? null : editing, values },
      });
      if (row?.id) await adminSetLinks({ data: { contentType: "recipe", contentId: row.id, relations: links } });
      try { window.localStorage.removeItem(`ps_recipe_autosave_${editing}`); } catch { /* ignore */ }
      closeEdit(true);
      await load();
    } finally { setBusy(false); }
  };


  if (editing) {
    const editor = (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-cream duration-200 animate-in fade-in">
        <header className="sticky top-0 z-20 border-b border-forest/10 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => closeEdit()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-forest/15 px-3 py-2 text-xs font-semibold text-charcoal/70 hover:bg-forest/5"
              >
                <ArrowLeft className="size-3.5" /> Recipes
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-display text-lg italic text-forest-deep sm:text-xl">
                    {form.title.trim() || (editing === "new" ? "New recipe" : "Edit recipe")}
                  </h2>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${form.status === "published" ? "bg-forest/15 text-forest" : "bg-charcoal/10 text-charcoal/60"}`}>
                    {form.status === "published" ? "Live" : form.status}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-charcoal/50">
                {[form.description, form.ingredientsText, form.instructionsText, form.tipsText].join(" ").trim().split(/\s+/).filter(Boolean).length} words
                {recipeDirty ? " · unsaved changes" : ""}
              </span>
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border border-forest/15 px-3 py-2 text-xs font-semibold text-forest hover:bg-forest/5 ${showPreview ? "bg-forest/10" : ""}`}
              >
                <Eye className="size-3.5" /> Preview
              </button>
              {form.slug && editing !== "new" && (
                <a
                  href={`/recipes/${form.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-forest/15 px-3 py-2 text-xs font-semibold text-forest hover:bg-forest/5"
                >
                  <ExternalLink className="size-3.5" /> Live
                </a>
              )}
              {editing !== "new" && (
                <ConfirmDelete label="Delete" itemTitle={form.title} onConfirm={async () => { await adminDeleteEntity({ data: { entity: "recipes", id: editing } }); closeEdit(true); await load(); }} />
              )}
              <button onClick={save} disabled={busy} className={btnCls}>
                <Save className="size-3.5" /> {busy ? "Saving…" : "Save recipe"}
              </button>
            </div>
          </div>
        </header>

        {restoreForm && (
          <div className="mx-auto mt-4 flex max-w-7xl flex-wrap items-center gap-3 px-4 sm:px-6">
            <p className="text-sm text-forest-deep">An autosaved draft of this recipe was found on this device.</p>
            <button type="button" className={btnCls} onClick={() => { setForm({ ...blank(), ...restoreForm.form }); if (Array.isArray(restoreForm.stepImages)) setStepImages(restoreForm.stepImages); setRestoreForm(null); }}>Restore autosaved draft</button>
            <button type="button" className={btnCls} onClick={() => { setRestoreForm(null); try { window.localStorage.removeItem(`ps_recipe_autosave_${editing}`); } catch { /* ignore */ } }}>Discard it</button>
          </div>
        )}
        {showPreview && (
          <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
            <section className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-sage">Recipe preview — as readers see it</p>
              <h2 className="mt-2 font-display text-3xl italic text-forest-deep">{form.title || "Untitled recipe"}</h2>
              {form.subtitle && <p className="mt-1 text-charcoal/65">{form.subtitle}</p>}
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-charcoal/55">
                Prep {Number(form.prep_minutes) || 0} min · Cook {Number(form.cook_minutes) || 0} min · Serves {form.servings || "—"} · {form.difficulty}
              </p>
              {form.description && <p className="mt-4 leading-relaxed text-charcoal/85">{form.description}</p>}
              <h3 className="mt-6 font-display text-xl italic text-forest-deep">Ingredients</h3>
              {textToIngredients(form.ingredientsText).map((g) => (
                <div key={g.group} className="mt-3">
                  {g.group !== "Ingredients" && <p className="text-sm font-bold text-forest-deep">{g.group}</p>}
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-charcoal/85">
                    {g.items.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
              ))}
              <h3 className="mt-6 font-display text-xl italic text-forest-deep">Method</h3>
              <ol className="mt-3 space-y-4">
                {textToInstructions(form.instructionsText).map((step, i) => (
                  <li key={i} className="text-sm leading-relaxed text-charcoal/85">
                    <span className="font-bold text-forest-deep">{i + 1}. </span>
                    {step.title && <span className="font-semibold">{step.title} — </span>}
                    {step.body}
                    {stepImages[i] && <img src={stepImages[i]!} alt="" className="mt-2 aspect-[4/5] w-full max-w-[320px] rounded-xl object-cover" />}
                  </li>
                ))}
              </ol>
              {lines(form.tipsText).length > 0 && (
                <>
                  <h3 className="mt-6 font-display text-xl italic text-forest-deep">Tips & storage</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-charcoal/85">
                    {lines(form.tipsText).map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </>
              )}
              {MACROS.some(([k]) => String((form as any)[k]).trim()) && (
                <p className="mt-6 rounded-xl bg-cream/60 p-3 text-xs text-charcoal/70">
                  Per serving: {MACROS.filter(([k]) => String((form as any)[k]).trim()).map(([k, label, unit]) => `${label} ${(form as any)[k]}${unit}`).join(" · ")}
                </p>
              )}
            </section>
          </div>
        )}
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
          <div className="min-w-0 space-y-6">
            <PanelCard title="Essentials" icon={ChefHat}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Recipe title"><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
                <Field label="Web address (slug)"><input className={inputCls} placeholder="auto from title" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></Field>
                <Field label="Subtitle" wide><input className={inputCls} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></Field>
                <Field label="Description" wide><textarea className={inputCls} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label="Prep (minutes)"><input className={inputCls} type="number" value={form.prep_minutes} onChange={(e) => setForm({ ...form, prep_minutes: Number(e.target.value) })} /></Field>
                <Field label="Cook (minutes)"><input className={inputCls} type="number" value={form.cook_minutes} onChange={(e) => setForm({ ...form, cook_minutes: Number(e.target.value) })} /></Field>
                <Field label="Serves"><input className={inputCls} placeholder="4" value={form.servings} onChange={(e) => setForm({ ...form, servings: e.target.value.replace(/\s*servings?$/i, "") })} /></Field>
                <Field label="Difficulty">
                  <select className={inputCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                    {DIFFICULTY.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </Field>
              </div>
            </PanelCard>

            <PanelCard title="Nutrition (per serving)">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {MACROS.map(([k, label, unit]) => (
                  <Field key={k} label={`${label}${unit ? ` (${unit})` : ""}`}>
                    <input className={inputCls} inputMode="decimal" value={(form as any)[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value.replace(/[^\d.]/g, "") })} />
                  </Field>
                ))}
              </div>
              <Field label="Other nutrition — “Sodium: 420mg” per line (optional)" wide>
                <textarea className={`${inputCls} mt-3`} rows={2} value={form.nutritionText} onChange={(e) => setForm({ ...form, nutritionText: e.target.value })} />
              </Field>
              <p className="mt-2 text-[11px] text-charcoal/50">Enter values you have verified. Leave blank rather than guessing.</p>
            </PanelCard>

            <PanelCard title="The method">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-semibold text-charcoal/60">
                  Ingredients — one per line. Start a line with “## ” for a group (e.g. “## Dressing”)
                  <textarea className={`${inputCls} mt-1.5`} rows={12} value={form.ingredientsText} onChange={(e) => setForm({ ...form, ingredientsText: e.target.value })} />
                </label>
                <label className="text-xs font-semibold text-charcoal/60">
                  Steps — one per line, no numbers needed. Optional title: “Roast the veg :: Spread on a tray…”
                  <textarea className={`${inputCls} mt-1.5`} rows={12} value={form.instructionsText} onChange={(e) => setForm({ ...form, instructionsText: e.target.value })} />
                </label>
                <label className="text-xs font-semibold text-charcoal/60 sm:col-span-2">
                  Tips, storage & swaps — one per line
                  <textarea className={`${inputCls} mt-1.5`} rows={5} value={form.tipsText} onChange={(e) => setForm({ ...form, tipsText: e.target.value })} />
                </label>
              </div>
            </PanelCard>

            <StepPhotosCard
              title={form.title}
              steps={textToInstructions(form.instructionsText).map((s) => (s.title ? `${s.title}: ${s.body}` : s.body))}
              images={stepImages}
              onChange={setStepImages}
            />
          </div>

          <aside className="min-w-0 space-y-6">
            <HeroImageCard
              heroId={form.hero_image_id}
              title={form.title}
              onChange={(id) => setForm({ ...form, hero_image_id: id })}
            />

            <PanelCard title="Publishing & SEO">
              <div className="space-y-3">
                <Field label="Status">
                  <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
                <label className="flex items-center gap-2 rounded-xl border border-forest/15 bg-cream/30 px-3 py-2.5 text-sm font-medium text-forest-deep">
                  <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
                  Feature on homepage
                </label>
                <Field label="Tags (comma separated)">
                  <input className={inputCls} placeholder="high-protein, quick, dinner" value={form.tagsText} onChange={(e) => setForm({ ...form, tagsText: e.target.value })} />
                </Field>
                <Field label="Meta title">
                  <input className={inputCls} placeholder="Meta title" value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} />
                </Field>
                <Field label="Meta description">
                  <textarea className={inputCls} rows={2} placeholder="Meta description" value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} />
                </Field>
                <Field label="Pinterest description">
                  <textarea className={inputCls} rows={2} placeholder="Pinterest description" value={form.pinterest_description} onChange={(e) => setForm({ ...form, pinterest_description: e.target.value })} />
                </Field>
              </div>
              <div className="mt-4">
                <SeoDoctor
                  kind="recipe"
                  extra={{ prepMinutes: Number(form.prep_minutes), cookMinutes: Number(form.cook_minutes), servings: String(form.servings ?? ""), calories: String(form.calories ?? ""), protein: String(form.protein ?? ""), hasImage: !!form.hero_image_id }}
                  value={{
                    slug: form.slug,
                    pinterest_description: form.pinterest_description,
                    title: form.title,
                    seo_title: form.seo_title,
                    seo_description: form.seo_description,
                    excerpt: form.description,
                    tags: form.tagsText,
                    content: recipeToHtml({
                      description: form.description,
                      ingredients: lines(form.ingredientsText).filter((l) => !l.startsWith("## ")),
                      instructions: lines(form.instructionsText),
                      nutrition: [
                        ...MACROS.filter(([k]) => String((form as any)[k]).trim()).map(([k, label, unit]) => `${label}: ${String((form as any)[k]).trim()}${unit}`),
                        ...lines(form.nutritionText),
                      ],
                      tips: lines(form.tipsText),
                    }),
                  }}
                  onApply={(p) => setForm({
                    ...form,
                    seo_title: p.seo_title ?? form.seo_title,
                    seo_description: p.seo_description ?? form.seo_description,
                    description: p.excerpt ?? form.description,
                    pinterest_description: p.pinterest_description ?? form.pinterest_description,
                  })}
                />
              </div>
            </PanelCard>

            <ConnectionsCard links={links} onChange={setLinks} selfId={editing === "new" ? null : editing} contextText={`${form.title} ${form.tagsText} ${form.ingredientsText}`} />
          </aside>
        </div>
      </div>
    );
    return typeof document !== "undefined" ? createPortal(editor, document.body) : editor;
  }

  return (
    <>
    {aiOpen && <AiRecipeWorkspace initialIdea={aiSeed} existingRows={rows ?? []} onClose={closeAi} onDone={load} />}
    <PanelCard
      title="Recipe CMS"
      icon={ChefHat}
      action={
        <div className="flex gap-2">
          <button onClick={openAi} className={btnCls}><Sparkles className="size-3.5" /> Create with AI</button>
          <button onClick={openNew} className="inline-flex items-center gap-1.5 rounded-xl border border-forest/15 px-4 py-2.5 text-xs font-semibold text-forest hover:bg-forest/5"><Plus className="size-3.5" /> Blank</button>
        </div>
      }
    >
      {!rows ? <SkeletonList rows={4} /> : rows.length === 0 ? (
        <EmptyState title="No recipes yet" hint="Describe a dish and the AI develops the full recipe, nutrition and photography for you." action={<button onClick={openAi} className={btnCls}><Sparkles className="size-3.5" /> Create with AI</button>} />
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="group flex items-center gap-3 rounded-xl border border-forest/8 bg-white px-3 py-3 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-charcoal">{r.title}</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-charcoal/40">
                  {r.status} · {(r.prep_minutes ?? 0) + (r.cook_minutes ?? 0)} min · {r.difficulty ?? "easy"}
                </p>
              </div>
              <button onClick={() => openEdit(r)} className="rounded-full border border-forest/15 px-3 py-1.5 text-[11px] font-semibold text-forest hover:bg-forest/5">Edit</button>
              <ConfirmDelete label="" itemTitle={r.title} onConfirm={async () => { await adminDeleteEntity({ data: { entity: "recipes", id: r.id } }); await load(); }} />
            </li>
          ))}
        </ul>
      )}
    </PanelCard>
    </>
  );
}
function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-[11px] font-semibold uppercase tracking-wide text-charcoal/55 ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      <div className="mt-1 normal-case tracking-normal">{children}</div>
    </label>
  );
}

function HeroImageCard({ heroId, title, onChange }: { heroId: string | null; title: string; onChange: (id: string | null) => void }) {
  const [media, setMedia] = useState<any[]>([]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pick, setPick] = useState(false);
  useEffect(() => { adminListMedia().then((m) => setMedia(m as any[])).catch(() => {}); }, []);
  useEffect(() => { if (!prompt && title) setPrompt(`${title}, plated plant-based dish, overhead natural light food photography`); }, [title]);
  const current = media.find((m) => m.id === heroId);

  const regenerate = async () => {
    if (!prompt.trim()) return;
    setBusy("Creating a new photo… (about 30–60s)"); setErr(null);
    try {
      const g: any = await generateStudioImage({ data: { preset: "blog_hero", subject: prompt, title } });
      const row: any = await adminAddMediaByUrl({ data: { url: g.preview_url, alt: title, title, tags: ["recipe"] } });
      setMedia((m) => [row, ...m]); onChange(row.id);
    } catch (e: any) { setErr(e?.message ?? "Photo generation failed"); } finally { setBusy(null); }
  };
  const upload = async (f?: File) => {
    if (!f) return;
    setBusy("Uploading…"); setErr(null);
    try {
      const row: any = await adminUploadMedia({ data: { fileName: f.name, contentType: f.type as any, base64: await toFile64(f), alt: title, tags: ["recipe"] } });
      setMedia((m) => [row, ...m]); onChange(row.id);
    } catch (e: any) { setErr(e?.message ?? "Upload failed"); } finally { setBusy(null); }
  };

  return (
    <PanelCard title="Main photo" icon={Wand2}>
      <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
        <div className="aspect-[4/3] overflow-hidden rounded-xl bg-forest/5">
          {current?.public_url ? <img src={current.public_url} alt={current.alt ?? ""} className="size-full object-cover" /> : <div className="grid size-full place-items-center text-xs text-charcoal/40">No photo yet</div>}
        </div>
        <div className="space-y-2">
          <Field label="Describe the photo for AI">
            <textarea className={inputCls} rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={regenerate} disabled={!!busy} className={btnCls}><Sparkles className="size-3.5" /> Regenerate with AI</button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-forest/15 px-4 py-2.5 text-xs font-semibold text-charcoal/70 hover:bg-forest/5">
              <Plus className="size-3.5" /> Upload photo
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            <button type="button" onClick={() => setPick((p) => !p)} className="rounded-xl border border-forest/15 px-4 py-2.5 text-xs font-semibold text-charcoal/70 hover:bg-forest/5">Choose from library</button>
          </div>
          {busy && <p className="text-xs text-forest">{busy}</p>}
          {err && <p className="text-xs text-destructive">{err}</p>}
          <p className="text-[11px] text-charcoal/50">The new photo is used after you press Save recipe.</p>
        </div>
      </div>
      {pick && (
        <div className="mt-3 grid max-h-72 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6">
          {media.filter((m) => (m.mime_type ?? "image").startsWith("image") && m.public_url).slice(0, 120).map((m) => (
            <button type="button" key={m.id} onClick={() => { onChange(m.id); setPick(false); }} className={`aspect-square overflow-hidden rounded-lg border-2 ${m.id === heroId ? "border-forest" : "border-transparent"}`}>
              <img src={m.public_url} alt={m.alt ?? ""} loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </PanelCard>
  );
}
