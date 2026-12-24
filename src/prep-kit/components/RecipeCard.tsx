import { Link } from "@tanstack/react-router";
import { Heart, Snowflake } from "lucide-react";
import type { Recipe } from "@/prep-kit/data/types";
import { useFavorites, useToggleFavorite } from "@/prep-kit/lib/data";
import { PrepImage } from "@/prep-kit/components/PrepImage";

export function RecipeCard({ r }: { r: Recipe }) {
  const favs = useFavorites();
  const toggle = useToggleFavorite();
  const fav = favs.data?.has(r.id) ?? false;
  return (
    <div className="group relative overflow-hidden rounded-[1.25rem] bg-white shadow-[0_10px_30px_rgba(42,95,58,.08)] ring-1 ring-[#2A5F3A]/[0.07] transition-shadow hover:shadow-[0_16px_40px_rgba(42,95,58,.14)]">
      <Link to="/prep-app/recipes/$id" params={{ id: r.id }} className="block">
        <div className="aspect-[4/3] overflow-hidden bg-[#F1EAD9]">
          <PrepImage src={r.image} alt={r.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        </div>
        <div className="p-4 pb-4 pr-12">
          <h3 className="line-clamp-2 font-display text-[17px] font-bold leading-snug text-[#173D26]">{r.title}</h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-[#5C6E60]">
            {r.totalMinutes} min · {r.nutrition.calories} kcal
            {r.freezer && <Snowflake className="h-3.5 w-3.5 text-[#2A5F3A]" aria-label="Freezer friendly" />}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#E4EFE3] px-2.5 py-1 text-[11px] font-bold text-[#2A5F3A]">Vegan</span>
            <span className="rounded-full bg-[#FAF6EE] px-2.5 py-1 text-[11px] font-bold text-[#41584A] ring-1 ring-[#2A5F3A]/10">{r.nutrition.protein}g protein</span>
          </div>
        </div>
      </Link>
      <button
        onClick={() => toggle.mutate({ id: r.id, on: !fav })}
        className="absolute bottom-4 right-4 rounded-full p-1 transition-transform active:scale-90"
        aria-label={fav ? "Remove from favourites" : "Save to favourites"}
        aria-pressed={fav}
      >
        <Heart className={`h-5 w-5 ${fav ? "fill-[#2A5F3A] text-[#2A5F3A]" : "text-[#8AA08F]"}`} />
      </button>
    </div>
  );
}
