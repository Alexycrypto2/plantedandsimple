import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Heart, Search } from "lucide-react";
import { RECIPES } from "@/prep-kit/data/recipes";
import { RecipeCard } from "@/prep-kit/components/RecipeCard";
import { Empty, PageHeader, PrepSkeleton } from "@/prep-kit/components/AppShell";
import { useFavorites } from "@/prep-kit/lib/data";

export const Route = createFileRoute("/_authenticated/prep-app/favourites")({
  head: () => ({ meta: [{ title: "Favourites — Planted & Simple" }, { name: "description", content: "The recipes you love, in one place." }] }),
  component: Favourites,
});

function Favourites() {
  const favs = useFavorites();
  const [q, setQ] = useState("");
  const list = useMemo(() => RECIPES.filter((r) => favs.data?.has(r.id) && (!q || (r.title + " " + r.ingredients.join(" ")).toLowerCase().includes(q.toLowerCase()))), [favs.data, q]);
  const total = favs.data?.size ?? 0;
  if (favs.isLoading) return <PrepSkeleton label="Loading your favourites" />;
  return (
    <div>
      <PageHeader eyebrow="Recipes you love" title="Favourites" />
      <p className="-mt-3 mb-5 text-sm text-[#41584A]">{total ? `${total} saved recipe${total === 1 ? "" : "s"}, ready whenever you are.` : "Your most-loved meals will live here."}</p>
      {total > 0 && (
        <label className="relative mb-6 block">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6E60]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your favourites…" className="h-11 w-full rounded-full border bg-white pl-10 pr-4 text-sm shadow-[0_4px_16px_rgba(42,95,58,.06)] outline-none focus:border-primary" />
        </label>
      )}
      {list.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{list.map((r) => <RecipeCard key={r.id} r={r} />)}</div>
      ) : total ? (
        <Empty title="No favourites match"><p>Try a different search.</p><button type="button" onClick={() => setQ("")} className="mt-4 rounded-full bg-[#2A5F3A] px-5 py-2.5 font-semibold text-white">Show all favourites</button></Empty>
      ) : (
        <Empty title="No favourites yet">
          <p>Tap the heart on any recipe and it will be kept here, ready for your next week.</p>
          <Link to="/prep-app/recipes" className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#2A5F3A] px-5 py-2.5 font-semibold text-white"><Heart className="h-4 w-4" /> Browse recipes</Link>
        </Empty>
      )}
    </div>
  );
}
