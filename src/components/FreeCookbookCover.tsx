const RECIPES = [
  { n: "04", name: "Crispy Tempeh Caesar Wraps" },
  { n: "07", name: "Red Lentil Coconut Dal" },
  { n: "10", name: "Creamy Sun-Dried Tomato Bean Pasta" },
];

/** Code-built free cookbook cover. Recipe numbers/names match the peek-inside
 * cards on /free exactly; do not replace with a baked-text mockup image. */
export function FreeCookbookCover({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-cream-warm px-6 py-8 text-center">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.25em] text-sage">
        PlantedAndSimple · Free starter cookbook
      </p>
      <p className={`mt-3 font-display italic leading-[1.05] text-forest-deep ${compact ? "text-2xl" : "text-4xl md:text-5xl"}`}>
        12 High-Protein
        <br />
        Plant Meals in 20 Minutes
      </p>
      <p className="mt-2 font-display text-lg italic text-forest">The 20-Minute Plant Protein Kitchen</p>
      {!compact && (
        <ul className="mt-6 w-full max-w-sm space-y-2 text-left">
          {RECIPES.map((r) => (
            <li key={r.n} className="flex items-baseline gap-3 rounded-xl bg-background px-4 py-2.5 shadow-card">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-sage">Recipe {r.n}</span>
              <span className="font-display text-base leading-tight text-forest-deep">{r.name}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-charcoal/60">
        12 recipes · 20 minutes · Free instant PDF
      </p>
    </div>
  );
}
