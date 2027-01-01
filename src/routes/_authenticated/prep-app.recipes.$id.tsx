import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Heart, ChefHat, X, ChevronLeft, ChevronRight, Minus, Plus, Play, Pause, Timer, Check, Star, Volume2 } from "lucide-react";
import { RECIPE_BY_ID, CATEGORY_LABEL } from "@/prep-kit/data/content";
import { useFavorites, useToggleFavorite } from "@/prep-kit/lib/data";
import { swapSuggestions } from "@/prep-kit/components/RecipePicker";
import { PrepImage } from "@/prep-kit/components/PrepImage";

export const Route = createFileRoute("/_authenticated/prep-app/recipes/$id")({
  loader: ({ params }) => {
    const r = RECIPE_BY_ID[params.id];
    if (!r) throw notFound();
    return { r };
  },
  head: ({ loaderData }) => loaderData
    ? { meta: [{ title: `${loaderData.r.title} — Planted & Simple` }, { name: "description", content: loaderData.r.description }, { property: "og:title", content: loaderData.r.title }, { property: "og:description", content: loaderData.r.description }] }
    : { meta: [{ title: "Recipe not found" }, { name: "robots", content: "noindex" }] },
  notFoundComponent: () => <p className="text-muted-foreground">That recipe isn't in the cookbook. <Link to="/prep-app/recipes" className="text-primary underline">Back to recipes</Link></p>,
  errorComponent: () => <p className="text-muted-foreground">This recipe couldn't load.</p>,
  component: RecipeDetail,
});

const FRACTIONS: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };

/** Scale the leading quantity of an ingredient line, e.g. "1 1/2 cups oats". */
function scaleIngredient(line: string, factor: number): string {
  if (factor === 1) return line;
  const m = line.match(/^\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.\d+|\d+\s*[¼½¾⅓⅔⅛]|[¼½¾⅓⅔⅛]|\d+)\s*/);
  if (!m) return line;
  let qty = 0;
  for (const part of m[1].trim().split(/\s+/)) {
    if (part.includes("/")) { const [a, b] = part.split("/").map(Number); qty += b ? a / b : 0; }
    else if (FRACTIONS[part]) qty += FRACTIONS[part];
    else if (/\d+[¼½¾⅓⅔⅛]$/.test(part)) qty += Number(part.slice(0, -1)) + FRACTIONS[part.slice(-1)];
    else qty += Number(part) || 0;
  }
  if (!qty) return line;
  const scaled = qty * factor;
  const pretty = Number.isInteger(scaled) ? String(scaled) : String(Math.round(scaled * 100) / 100);
  return `${pretty} ${line.slice(m[0].length)}`;
}

function RecipeDetail() {
  const { r } = Route.useLoaderData();
  const favs = useFavorites();
  const toggle = useToggleFavorite();
  const fav = favs.data?.has(r.id) ?? false;
  const [cooking, setCooking] = useState(false);
  const baseServes = Number(r.serves.match(/\d+/)?.[0] ?? 1) || 1;
  const [servings, setServings] = useState(baseServes);
  const similar = swapSuggestions(r.id, r.category === "breakfast" ? "breakfast" : r.category === "snack" ? "snack" : "dinner").slice(0, 3);

  if (cooking) return <CookingMode recipe={r} ingredients={r.ingredients.map((x: string) => scaleIngredient(x, servings / baseServes))} fav={fav} onFav={() => toggle.mutate({ id: r.id, on: !fav })} onClose={() => setCooking(false)} />;

  const n = r.nutrition;
  return (
    <article className="space-y-8">
      <Link to="/prep-app/recipes" className="inline-flex items-center gap-1 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Recipes</Link>
      <div className="grid gap-6 md:grid-cols-2">
        <PrepImage src={r.image} alt={r.title} className="aspect-[4/3] w-full rounded-2xl object-cover shadow-md" />
        <div>
          <p className="eyebrow">Recipe No. {r.num} · {CATEGORY_LABEL[r.category]} · Cookbook p.{r.cookbookPage}</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight text-primary">{r.title}</h1>
          <p className="mt-3 italic text-muted-foreground">{r.description}</p>
          <div className="mt-5 grid grid-cols-5 gap-2 text-center">
            {[["Cal", n.calories, ""], ["Protein", n.protein, "g"], ["Carbs", n.carbs, "g"], ["Fat", n.fat, "g"], ["Fiber", n.fiber, "g"]].map(([l, v, u]) => (
              <div key={l as string} className="rounded-lg bg-secondary py-2"><p className="font-display font-bold text-primary">{v}{u}</p><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{l}</p></div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2 text-center">
            {[["Prep", r.prep], ["Cook", r.cook], ["Serves", String(servings)], ["Level", r.level]].map(([l, v]) => (
              <div key={l} className="rounded-lg bg-primary py-2 text-primary-foreground"><p className="font-display text-sm font-bold">{v}</p><p className="text-[10px] uppercase tracking-wider opacity-80">{l}</p></div>
            ))}
          </div>
          <div className="mt-5 flex gap-2">
            <button onClick={() => setCooking(true)} className="flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 font-semibold text-gold-foreground"><ChefHat className="h-4 w-4" /> Start cooking</button>
            <button onClick={() => toggle.mutate({ id: r.id, on: !fav })} className="flex items-center gap-2 rounded-full border px-5 py-2.5 font-semibold text-primary">
              <Heart className={`h-4 w-4 ${fav ? "fill-gold text-gold" : ""}`} /> {fav ? "Saved" : "Save"}
            </button>
          </div>
        </div>
      </div>

      {r.why.length > 0 && (
        <section className="rounded-2xl border-l-4 border-gold bg-accent p-5">
          <p className="eyebrow">Why you'll love this</p>
          <ul className="mt-2 space-y-1 text-sm">{r.why.map((w: string) => <li key={w}>{w}</li>)}</ul>
        </section>
      )}

      <div className="grid gap-8 md:grid-cols-[1fr_1.4fr]">
        <section>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-primary">Ingredients</h2>
            <div className="flex items-center gap-2" aria-label="Servings">
              <button onClick={() => setServings(Math.max(1, servings - 1))} disabled={servings <= 1} className="rounded-full border p-1.5 text-primary disabled:opacity-40" aria-label="Fewer servings"><Minus className="h-4 w-4" /></button>
              <span className="min-w-16 text-center text-sm font-semibold text-primary">{servings} serving{servings > 1 ? "s" : ""}</span>
              <button onClick={() => setServings(Math.min(12, servings + 1))} disabled={servings >= 12} className="rounded-full border p-1.5 text-primary disabled:opacity-40" aria-label="More servings"><Plus className="h-4 w-4" /></button>
            </div>
          </div>
          {servings !== baseServes && <p className="mt-1 text-xs text-muted-foreground">Quantities scaled from the cookbook's {baseServes} servings. Nutrition above is per serving.</p>}
          <ul className="mt-3 divide-y rounded-2xl border bg-card">
            {r.ingredients.map((i: string, k: number) => <li key={k} className="px-4 py-2.5 text-sm">{scaleIngredient(i, servings / baseServes)}</li>)}
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-bold text-primary">Method</h2>
          <ol className="mt-3 space-y-3">
            {r.steps.map((s: string, k: number) => (
              <li key={k} className="flex gap-3"><span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{k + 1}</span><p className="pt-0.5 text-sm leading-relaxed">{s}</p></li>
            ))}
          </ol>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5">
          <p className="eyebrow">Storage & reheating</p>
          <dl className="mt-2 space-y-2 text-sm">
            {r.storage.fridge && <div><dt className="font-semibold text-primary">Refrigerator</dt><dd>{r.storage.fridge}</dd></div>}
            {r.storage.freezer && <div><dt className="font-semibold text-primary">Freezer</dt><dd>{r.storage.freezer}</dd></div>}
            {r.storage.reheat && <div><dt className="font-semibold text-primary">Reheating</dt><dd>{r.storage.reheat}</dd></div>}
          </dl>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <p className="eyebrow">Chef's tips</p>
          <dl className="mt-2 space-y-2 text-sm">
            {r.tips.substitutions && <div><dt className="font-semibold text-primary">Substitutions</dt><dd>{r.tips.substitutions}</dd></div>}
            {r.tips.serving && <div><dt className="font-semibold text-primary">Serving suggestion</dt><dd>{r.tips.serving}</dd></div>}
            {r.tips.variations && <div><dt className="font-semibold text-primary">Variation</dt><dd>{r.tips.variations}</dd></div>}
          </dl>
        </section>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold text-primary">Similar recipes</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {similar.map((s) => (
            <Link key={s.id} to="/prep-app/recipes/$id" params={{ id: s.id }} className="flex items-center gap-3 rounded-xl border bg-card p-2">
              <PrepImage src={s.image} alt={s.title} className="h-14 w-14 flex-none rounded-lg object-cover" />
              <div><p className="line-clamp-2 text-sm font-semibold text-primary">{s.title}</p><p className="text-xs text-muted-foreground">{s.nutrition.protein}g protein</p></div>
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}


function stepSeconds(text: string): number | null {
  const range = text.match(/(\d+)\s*[–-]\s*(\d+)\s*(minutes?|mins?|seconds?|secs?|hours?)/i);
  const single = text.match(/(\d+(?:\.\d+)?)\s*(minutes?|mins?|seconds?|secs?|hours?)/i);
  const m = range ?? single;
  if (!m) return null;
  const value = range ? Number(m[2]) : Number(m[1]);
  const unit = (range ? m[3] : m[2]).toLowerCase();
  return Math.round(value * (unit.startsWith("hour") ? 3600 : unit.startsWith("min") ? 60 : 1));
}
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function CookingMode({ recipe: r, ingredients, fav, onFav, onClose }: {
  recipe: any; ingredients: string[]; fav: boolean; onFav: () => void; onClose: () => void;
}) {
  const steps: string[] = r.steps;
  const [phase, setPhase] = useState<"ingredients" | "steps" | "finish">("ingredients");
  const [i, setI] = useState(0);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(1);
  const [rating, setRating] = useState(() => Number(localStorage.getItem(`prep-rating-${r.id}`) ?? 0));
  const total = stepSeconds(steps[i] ?? "");
  const [left, setLeft] = useState<number | null>(null);
  const [timerOn, setTimerOn] = useState(false);
  const utter = useRef<SpeechSynthesisUtterance | null>(null);

  const stopVoice = () => { window.speechSynthesis?.cancel(); setSpeaking(false); setPaused(false); };
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  useEffect(() => { setLeft(total); setTimerOn(false); }, [i, phase]); // eslint-disable-line
  useEffect(() => {
    if (!timerOn || left === null) return;
    if (left <= 0) {
      setTimerOn(false);
      try {
        const ctx = new AudioContext(); const o = ctx.createOscillator(); const g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.15;
        o.start(); o.stop(ctx.currentTime + 0.7);
      } catch { /* sound is a bonus */ }
      return;
    }
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [timerOn, left]);

  const speak = () => {
    if (!("speechSynthesis" in window)) return;
    if (speaking && !paused) { window.speechSynthesis.pause(); setPaused(true); return; }
    if (speaking && paused) { window.speechSynthesis.resume(); setPaused(false); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(`Step ${i + 1} of ${steps.length}. ${r.stepTitles?.[i] ?? ""} ${steps[i]}`);
    u.rate = rate; utter.current = u;
    u.onend = () => { setSpeaking(false); setPaused(false); };
    u.onerror = () => { setSpeaking(false); setPaused(false); };
    setSpeaking(true); setPaused(false);
    window.speechSynthesis.speak(u);
  };
  const go = (next: number) => { stopVoice(); setI(Math.min(steps.length - 1, Math.max(0, next))); };
  useEffect(() => {
    const next = r.stepImages?.[i + 1];
    if (next) { const img = new Image(); img.src = next; }
  }, [i, r.stepImages]);
  // Honest step photos: the step's own distinct photo when the site has
  // one; the hero only on the first and last step; a clean no-photo panel
  // in between — never the same picture repeated on every step.
  const stepImage: string | null = r.stepImages?.[i] ?? null;
  const edgeStep = i === 0 || i === steps.length - 1;
  const noPhotoPanel = (
    <div className="mt-4 flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-[1.75rem] border border-[#2A5F3A]/15 bg-white shadow-md" role="img" aria-label={`Step ${i + 1}`}>
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2A5F3A]/10 font-display text-2xl font-bold text-[#2A5F3A]">{i + 1}</span>
      <p className="px-6 text-center text-sm font-semibold text-[#173F2C]/70">{r.stepTitles?.[i] ?? `Step ${i + 1}`}</p>
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B98A2F]">Follow the words below</p>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF6EE] text-[#173F2C]">
      <style>{`@keyframes cook-bloom{0%{transform:scale(.3) rotate(-14deg);opacity:0}60%{transform:scale(1.12) rotate(4deg);opacity:1}100%{transform:scale(1);opacity:1}}@keyframes cook-petal{0%{transform:translate(-50%,-50%) rotate(var(--r)) translateY(0) scale(.4);opacity:0}40%{opacity:1}100%{transform:translate(-50%,-50%) rotate(var(--r)) translateY(-110px) scale(1);opacity:0}}`}</style>
      <div className="mx-auto flex min-h-full w-full max-w-xl flex-col px-5 pb-8 pt-5">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate font-display text-lg font-bold">{r.title}</p>
          <button onClick={() => { stopVoice(); onClose(); }} aria-label="Close cooking mode" className="rounded-full border border-[#2A5F3A]/20 bg-white p-2"><X className="h-5 w-5" /></button>
        </div>

        {phase === "ingredients" && (
          <>
            <PrepImage src={r.image} alt={r.title} className="mt-4 aspect-[4/3] w-full rounded-[1.75rem] object-cover shadow-md" />
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.22em] text-[#B98A2F]">Before you start</p>
            <h2 className="mt-1 font-display text-3xl font-bold">Ingredients checklist</h2>
            <p className="mt-1 text-sm text-[#173F2C]/70">Tick each one as you get it ready. {checked.size} of {ingredients.length} ready.</p>
            <ul className="mt-4 divide-y divide-[#2A5F3A]/10 rounded-[1.5rem] border border-[#2A5F3A]/10 bg-white px-4">
              {ingredients.map((ing, k) => (
                <li key={k}>
                  <button onClick={() => setChecked((prev) => { const n = new Set(prev); n.has(k) ? n.delete(k) : n.add(k); return n; })}
                    className="flex w-full items-center gap-3 py-3 text-left text-sm">
                    <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-full border ${checked.has(k) ? "border-[#2A5F3A] bg-[#2A5F3A] text-white" : "border-[#2A5F3A]/30 text-transparent"}`}><Check className="h-4 w-4" /></span>
                    <span className={checked.has(k) ? "line-through opacity-50" : ""}>{ing}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button onClick={() => setPhase("steps")} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#2A5F3A] py-4 font-bold text-white shadow-md">
              <ChefHat className="h-5 w-5" /> Start cooking
            </button>
          </>
        )}

        {phase === "steps" && (
          <>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#2A5F3A]/15">
              <div className="h-full rounded-full bg-[#C9A227] transition-all" style={{ width: `${((i + 1) / steps.length) * 100}%` }} />
            </div>
            {stepImage || edgeStep
              ? <PrepImage src={stepImage} fallbackSrc={edgeStep ? r.image : null} alt={r.stepTitles?.[i] ?? `Step ${i + 1}`} className="mt-4 aspect-[4/3] w-full rounded-[1.75rem] object-cover shadow-md" fallbackNode={noPhotoPanel} />
              : noPhotoPanel}
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.22em] text-[#B98A2F]">Step {i + 1} of {steps.length}</p>
            {r.stepTitles?.[i] && <h2 className="mt-1 font-display text-2xl font-bold">{r.stepTitles[i]}</h2>}
            <p className="mt-3 text-xl font-medium leading-relaxed">{steps[i]}</p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button onClick={speak} className="flex items-center gap-2 rounded-full bg-[#2A5F3A] px-5 py-3 font-bold text-white shadow-md">
                {speaking && !paused ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                {speaking ? (paused ? "Resume voice" : "Pause voice") : "Listen to step"}
              </button>
              <span className="flex items-center gap-1 text-sm font-semibold"><Volume2 className="h-4 w-4 text-[#B98A2F]" />
                {[0.75, 1, 1.25].map((v) => (
                  <button key={v} onClick={() => { setRate(v); if (speaking) stopVoice(); }}
                    className={`rounded-full px-2.5 py-1 ${rate === v ? "bg-[#C9A227] text-white" : "bg-white text-[#173F2C]/70"}`}>{v}×</button>
                ))}
              </span>
              {total !== null && left !== null && (
                <button onClick={() => { if (left <= 0) setLeft(total); setTimerOn(!timerOn); }}
                  className={`flex items-center gap-2 rounded-full px-5 py-3 font-bold shadow-md ${left <= 0 ? "bg-[#C9A227] text-white" : "bg-white text-[#173F2C]"}`}>
                  <Timer className="h-5 w-5" /> {left <= 0 ? "Time up — tap to reset" : `${timerOn ? "Pause" : "Start"} timer ${clock(left)}`}
                </button>
              )}
            </div>

            <div className="mt-auto flex gap-3 pt-8">
              <button disabled={i === 0} onClick={() => go(i - 1)} className="flex flex-1 items-center justify-center gap-1 rounded-full border border-[#2A5F3A]/30 bg-white py-4 font-bold disabled:opacity-40"><ChevronLeft className="h-5 w-5" /> Back</button>
              {i < steps.length - 1
                ? <button onClick={() => go(i + 1)} className="flex flex-1 items-center justify-center gap-1 rounded-full bg-[#C9A227] py-4 font-bold text-white shadow-md">Next <ChevronRight className="h-5 w-5" /></button>
                : <button onClick={() => { stopVoice(); setPhase("finish"); }} className="flex-1 rounded-full bg-[#C9A227] py-4 font-bold text-white shadow-md">Finish</button>}
            </div>
          </>
        )}

        {phase === "finish" && (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className="relative">
              {Array.from({ length: 10 }).map((_, k) => (
                <span key={k} className="absolute left-1/2 top-1/2 h-4 w-2.5 rounded-full bg-[#C9A227]"
                  style={{ ["--r" as string]: `${k * 36}deg`, animation: `cook-petal 1.4s ease-out ${k * 0.05}s both` }} />
              ))}
              <PrepImage src={r.image} alt={r.title} className="h-44 w-44 rounded-full border-4 border-[#C9A227] object-cover shadow-lg"
                style={{ animation: "cook-bloom .9s cubic-bezier(.2,1.4,.4,1) both" }} />
            </div>
            <p className="mt-7 text-xs font-bold uppercase tracking-[0.22em] text-[#B98A2F]">You did it</p>
            <h2 className="mt-1 font-display text-3xl font-bold">{r.title} is ready</h2>
            <p className="mt-2 text-sm text-[#173F2C]/70">Rate it, save it to favourites, and enjoy.</p>
            <div className="mt-5 flex gap-1" aria-label="Rate this recipe">
              {[1, 2, 3, 4, 5].map((v) => (
                <button key={v} aria-label={`${v} stars`} onClick={() => { setRating(v); localStorage.setItem(`prep-rating-${r.id}`, String(v)); }}>
                  <Star className={`h-9 w-9 ${v <= rating ? "fill-[#C9A227] text-[#C9A227]" : "text-[#173F2C]/30"}`} />
                </button>
              ))}
            </div>
            <div className="mt-7 flex w-full gap-3">
              <button onClick={onFav} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#2A5F3A]/30 bg-white py-4 font-bold">
                <Heart className={`h-5 w-5 ${fav ? "fill-[#C9A227] text-[#C9A227]" : ""}`} /> {fav ? "Saved" : "Add to favourites"}
              </button>
              <button onClick={onClose} className="flex-1 rounded-full bg-[#2A5F3A] py-4 font-bold text-white shadow-md">Done — enjoy!</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
