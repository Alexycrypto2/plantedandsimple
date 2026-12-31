import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, Leaf, SlidersHorizontal } from "lucide-react";
import { RECIPES } from "@/prep-kit/data/recipes";
import { CATEGORY_LABEL } from "@/prep-kit/data/content";
import { COOKBOOKS } from "@/prep-kit/data/library";
import { RecipeCard } from "@/prep-kit/components/RecipeCard";
import { Empty } from "@/prep-kit/components/AppShell";
import { useFavorites } from "@/prep-kit/lib/data";

export const Route = createFileRoute("/_authenticated/prep-app/recipes/")({
  head: () => ({ meta: [{ title: "Recipes — Planted & Simple" }, { name: "description", content: "Every plant-based recipe from your cookbooks." }, { property: "og:title", content: "Recipes — Planted & Simple" }, { property: "og:description", content: "Every recipe from your cookbooks." }] }),
  validateSearch: (s: Record<string, unknown>): { fav?: boolean; q?: string } => ({
    ...(s["fav"] === true || s["fav"] === "true" ? { fav: true } : {}),
    ...(typeof s["q"] === "string" && s["q"].trim() ? { q: s["q"] } : {}),
  }),
  component: Recipes,
});

const PROTEINS = ["tofu", "tempeh", "seitan", "lentil", "chickpea", "bean", "edamame"];

function Recipes() {
  const { fav, q: qParam } = Route.useSearch();
  const [q, setQ] = useState(qParam ?? "");
  const [cat, setCat] = useState<string>("all");
  const [prot, setProt] = useState<string | null>(null);
  const [book, setBook] = useState<string>("all");
  const [maxTime, setMaxTime] = useState<number | null>(null);
  const [minProtein, setMinProtein] = useState<number | null>(null);
  const [freezer, setFreezer] = useState(false);
  const [favOnly, setFavOnly] = useState(!!fav);
  const [showFilters, setShowFilters] = useState(true);
  useEffect(() => setFavOnly(!!fav), [fav]);
  useEffect(() => { if (qParam !== undefined) setQ(qParam); }, [qParam]);
  const favs = useFavorites();

  const list = useMemo(() => RECIPES.filter((r) =>
    (book === "all" || (r.cookbook ?? "core") === book) &&
    (cat === "all" || r.category === cat) &&
    (!prot || r.proteins.some((p) => p.includes(prot))) &&
    (!maxTime || r.totalMinutes <= maxTime) &&
    (!minProtein || r.nutrition.protein >= minProtein) &&
    (!freezer || r.freezer) &&
    (!favOnly || favs.data?.has(r.id)) &&
    (!q || (r.title + " " + r.ingredients.join(" ")).toLowerCase().includes(q.toLowerCase())),
  ), [q, book, cat, prot, maxTime, minProtein, freezer, favOnly, favs.data]);

  const chip = (on: boolean) => `whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold ${on ? "border-[#2A5F3A] bg-[#2A5F3A] text-white" : "bg-card text-primary hover:border-primary/50"}`;

  return (
    <div>
      <div className="mb-4">
        <h1 className="flex items-center gap-2 font-display text-4xl leading-tight text-[#173D26]">Recipes <Leaf className="h-6 w-6 text-[#2A5F3A]" /></h1>
        <p className="mt-1 text-sm text-muted-foreground">{RECIPES.length} nourishing vegan recipes{list.length !== RECIPES.length ? ` · ${list.length} shown` : ""}</p>
      </div>
      {COOKBOOKS.length > 1 && (
        <div className="-mx-4 mb-3 flex gap-2 no-scrollbar overflow-x-auto px-4 pb-1">
          {[{ slug: "all", title: "All cookbooks" }, ...COOKBOOKS].map((b) => <button key={b.slug} className={chip(book === b.slug)} onClick={() => setBook(b.slug)}>{b.title}</button>)}
        </div>
      )}
      <div className="mb-4 flex items-center gap-2">
        <label className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input className="h-11 w-full rounded-full border bg-white pl-10 pr-4 text-sm shadow-[0_4px_16px_rgba(42,95,58,.06)] outline-none focus:border-primary"
            placeholder={`Search ${RECIPES.length} vegan recipes…`} value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <button type="button" onClick={() => setShowFilters(!showFilters)} aria-pressed={showFilters} aria-label="Toggle filters"
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl shadow-sm ${showFilters ? "bg-[#2A5F3A] text-white" : "border bg-card text-primary"}`}>
          <SlidersHorizontal className="h-5 w-5" />
        </button>
      </div>
      <div className="-mx-4 mb-3 flex gap-2 no-scrollbar overflow-x-auto px-4 pb-1">
        {["all", ...Object.keys(CATEGORY_LABEL)].map((c) => <button key={c} className={chip(cat === c)} onClick={() => setCat(c)}>{c === "all" ? "All" : CATEGORY_LABEL[c]}</button>)}
        <button className={chip(maxTime === 15)} onClick={() => setMaxTime(maxTime === 15 ? null : 15)}>Under 15 min</button>
        <button className={chip(minProtein === 30)} onClick={() => setMinProtein(minProtein === 30 ? null : 30)}>High Protein</button>
      </div>
      {showFilters && (
        <div className="-mx-4 mb-6 flex gap-2 no-scrollbar overflow-x-auto px-4 pb-1">
          {PROTEINS.map((p) => <button key={p} className={`${chip(prot === p)} capitalize`} onClick={() => setProt(prot === p ? null : p)}>{p === "bean" ? "Beans" : p}</button>)}
          {[20, 30].map((t) => <button key={t} className={chip(maxTime === t)} onClick={() => setMaxTime(maxTime === t ? null : t)}>{t} min or less</button>)}
          <button className={chip(minProtein === 20)} onClick={() => setMinProtein(minProtein === 20 ? null : 20)}>20g+ protein</button>
          <button className={chip(freezer)} onClick={() => setFreezer(!freezer)}>Freezer friendly</button>
          <button className={chip(favOnly)} onClick={() => setFavOnly(!favOnly)}>Favourites</button>
        </div>
      )}
      {list.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{list.map((r) => <RecipeCard key={r.id} r={r} />)}</div>
      ) : (
        <Empty title="No recipes match"><p>Try a different search, or clear the filters to see every recipe again.</p><button type="button" onClick={() => { setQ(""); setCat("all"); setProt(null); setBook("all"); setMaxTime(null); setMinProtein(null); setFreezer(false); setFavOnly(false); }} className="mt-4 rounded-full bg-[#2A5F3A] px-5 py-2.5 font-semibold text-white">Clear filters</button></Empty>
      )}
    </div>
  );
}
