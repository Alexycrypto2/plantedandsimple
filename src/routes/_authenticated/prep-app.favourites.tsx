import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Clock, Heart, Search } from "lucide-react";
import { RECIPES } from "@/prep-kit/data/recipes";
import { Empty, PageHeader, PrepSkeleton } from "@/prep-kit/components/AppShell";
import { CARD, LibraryTabs } from "@/prep-kit/components/ProfileKit";
import { PrepImage } from "@/prep-kit/components/PrepImage";
import { useFavorites, useToggleFavorite } from "@/prep-kit/lib/data";

export const Route = createFileRoute("/_authenticated/prep-app/favourites")({
  head: () => ({ meta: [{ title: "Favourites — Planted & Simple" }, { name: "description", content: "The recipes you love, in one place." }] }),
  component: Favourites,
});

function Favourites() {
  const favs = useFavorites();
  const toggle = useToggleFavorite();
  const [q, setQ] = useState("");
  const list = useMemo(() => RECIPES.filter((r) => favs.data?.has(r.id) && (!q || (r.title + " " + r.ingredients.join(" ")).toLowerCase().includes(q.toLowerCase()))), [favs.data, q]);
  const total = favs.data?.size ?? 0;
  if (favs.isLoading) return <PrepSkeleton label="Loading your favourites" />;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="My Library" title="Favourites" />
      <LibraryTabs active="/prep-app/favourites" />
      <p className="-mt-2 mb-5 text-sm text-[#41584A]">{total ? `${total} saved recipe${total === 1 ? "" : "s"}, ready whenever you are.` : "Your most-loved meals will live here."}</p>
      <label className="relative mb-6 block">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6E60]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your favourites…" className="h-11 w-full rounded-full border border-[#2A5F3A]/10 bg-white pl-10 pr-4 text-sm shadow-[0_4px_16px_rgba(42,95,58,.06)] outline-none focus:border-[#2A5F3A]" />
      </label>
      {list.length ? (
        <ul className="grid gap-3 lg:grid-cols-2">
          {list.map((r) => (
            <li key={r.id} className={`${CARD} flex items-stretch`}>
              <Link to="/prep-app/recipes/$id" params={{ id: r.id }} className="flex min-w-0 flex-1 items-center gap-3 p-3">
                <PrepImage src={r.image} alt="" className="h-20 w-24 flex-none rounded-2xl object-cover" />
                <span className="min-w-0">
                  <span className="block font-display text-lg font-bold leading-snug text-[#173D26]">{r.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold capitalize text-[#41584A]">
                    <span>{r.category}</span>
                    <span aria-hidden>·</span>
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{r.totalMinutes} min</span>
                    <span aria-hidden>·</span>
                    <span>{r.nutrition.protein}g protein</span>
                  </span>
                </span>
              </Link>
              <button type="button" aria-label={`Remove ${r.title} from favourites`} disabled={toggle.isPending}
                onClick={() => toggle.mutate({ id: r.id, on: false })}
                className="grid w-14 flex-none place-items-center text-[#2A5F3A] transition hover:bg-[#FAF6EE]">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#EAF2E4]"><Heart className="h-4.5 w-4.5 fill-current" /></span>
              </button>
            </li>
          ))}
        </ul>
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
