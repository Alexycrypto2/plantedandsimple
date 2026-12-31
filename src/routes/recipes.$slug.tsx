import { pageHead, pageUrl, plainDescription, jsonLd, breadcrumbs, absoluteImage, formatContentDate, isUpdatedAfterPublished } from "@/lib/seo";
import { recipeJsonLd, recipeTotalMinutes } from "@/lib/recipe-schema";
import { cleanStep, cleanStepText, cleanTip, cleanServings, usNutritionLabel } from "@/lib/recipe-clean";
import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { ContentEndFunnel } from "@/components/site/ContentEndFunnel";
import { NewsletterPopup } from "@/components/NewsletterPopup";
import { fallbackRecipe } from "@/lib/fallback-content";
import { MediaImage, Pill } from "@/components/site/primitives";
import { cfImage } from "@/lib/cf-image";
import { getRecipeBySlug } from "@/lib/library/library.functions";
import { trackEvent } from "@/lib/analytics";
import type { Recipe } from "@/lib/library/types";
import { getPageLinks, type PageLinks } from "@/lib/linking/linking.functions";
import { RelatedSection, HubPills, PairingCallout } from "@/components/site/RelatedLinks";
import { RecipeToolbar, ScalableIngredients, KitchenNote, PrintSheet } from "@/components/site/RecipeTools";

type Data = { recipe: Recipe; related: { recipes: any[]; blogs: any[]; products: any[] }; links?: PageLinks | null };

export const Route = createFileRoute("/recipes/$slug")({
  component: RecipeDetail,
  loader: async ({ params }): Promise<Data> => {
    let res: Data | null = null;
    const linksP = getPageLinks({ data: { type: "recipe", slug: params.slug } }).catch(() => null);
    try { res = (await getRecipeBySlug({ data: { slug: params.slug } })) as Data | null; } catch { res = null; }
    if (!res) res = fallbackRecipe(params.slug) as Data | null;
    if (!res) throw notFound();
    return { ...res, links: await linksP };
  },
  head: ({ loaderData, params }) => {
    const recipe = loaderData?.recipe;
    const path = `/recipes/${encodeURIComponent(params.slug)}`;
    const title = recipe?.seo_title?.trim() || `${recipe?.title ?? "Recipe not found"} — PlantedAndSimple`;
    const description = plainDescription(recipe?.seo_description?.trim() || recipe?.description || "Explore plant-based recipes from PlantedAndSimple.");
    const head = pageHead(path, title, description, "article");
    if (!recipe) return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
    const image = absoluteImage(recipe.hero_image_url);
    const total = (recipe.prep_minutes ?? 0) + (recipe.cook_minutes ?? 0);
    return {
      ...head,
      meta: [...head.meta, ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : [])],
      scripts: [jsonLd(recipeJsonLd(recipe, pageUrl(path), image)), breadcrumbs("Recipes", "/recipes", recipe.title, path)],
    };
  },
  notFoundComponent: RecipeMissing,
  errorComponent: RecipeError,
});

function RecipeError({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  return (
    <SiteLayout>
      <section className="mx-auto max-w-2xl px-6 py-32 text-center">
        <h1 className="font-display text-4xl italic text-forest-deep">We couldn&apos;t open this recipe</h1>
        <p className="mt-4 text-charcoal/60">The recipe is safe. Try loading it again or return to the recipe library.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button onClick={() => { void router.invalidate(); reset(); }} className="rounded-full bg-forest px-8 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-cream">Try again</button>
          <Link to="/recipes" className="rounded-full border border-forest/20 px-8 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-forest">Recipe library</Link>
        </div>
        <p className="sr-only">{error instanceof Error ? error.message : String(error)}</p>
      </section>
    </SiteLayout>
  );
}

function RecipeMissing() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-2xl px-6 py-32 text-center">
        <h1 className="font-display text-4xl italic text-forest-deep">Recipe not found</h1>
        <p className="mt-4 text-charcoal/60">This recipe may have moved or is not published yet.</p>
        <Link to="/recipes" className="mt-8 inline-flex rounded-full bg-forest px-8 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-cream">
          Back to the library
        </Link>
      </section>
    </SiteLayout>
  );
}

function RecipeDetail() {
  const { recipe: r, related, links } = Route.useLoaderData() as Data;
  const total = recipeTotalMinutes(r);

  useEffect(() => {
    void trackEvent("recipe_view", { refId: (r as any).id ?? null, refSlug: r.slug });
  }, [r.slug]);

  return (
    <SiteLayout>
      <article className="mx-auto max-w-4xl px-5 pt-6 pb-12 sm:px-6 sm:pt-10 md:py-16">
        <header className="text-center">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-sage">Recipe</p>
          <h1 className="mt-2 font-display text-3xl italic leading-[1.1] text-forest-deep sm:mt-4 sm:text-4xl md:text-5xl lg:text-6xl">{r.title}</h1>
          {r.subtitle ? <p className="mt-2 text-base text-charcoal/65 sm:mt-4 sm:text-lg">{r.subtitle}</p> : null}
          {(r.published_at || r.updated_at) ? (
            <p className="mt-2 text-xs text-charcoal/55">
              By the <Link to="/about" className="underline underline-offset-2">PlantedAndSimple Kitchen</Link>
              {r.published_at ? <> · Published <time dateTime={r.published_at}>{formatContentDate(r.published_at)}</time></> : null}
              {isUpdatedAfterPublished(r.published_at, r.updated_at) ? <> · Updated <time dateTime={r.updated_at ?? undefined}>{formatContentDate(r.updated_at)}</time></> : null}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap justify-center gap-1.5 sm:mt-6 sm:gap-2">
            {r.prep_minutes ? <Pill>{r.prep_minutes} min prep</Pill> : null}
            {r.cook_minutes ? <Pill>{r.cook_minutes} min cook</Pill> : null}
            {total ? <Pill>{total} min total</Pill> : null}
            {cleanServings(r.servings) ? <Pill>Serves {cleanServings(r.servings)}</Pill> : null}
            <Pill>{r.difficulty}</Pill>
          </div>
          <HubPills links={links ?? null} />
          <RecipeToolbar title={r.title} image={r.hero_image_url} path={`/recipes/${r.slug}`} pinText={r.pinterest_description || r.seo_description || r.description} steps={r.instructions ?? []} groups={r.ingredients ?? []} />
        </header>

        <MediaImage src={r.hero_image_url} alt={r.title} ratio="aspect-[4/5]" className="mx-auto mt-5 w-full max-w-[440px] rounded-2xl sm:mt-10 sm:rounded-[2rem]" priority width={1200} />

        {r.description ? <p className="mt-10 text-lg leading-relaxed text-charcoal/75">{r.description}</p> : null}

        <div id="recipe-card" className="mt-14 grid scroll-mt-24 gap-12 md:grid-cols-[minmax(0,1fr)_1.4fr]">
          <ScalableIngredients groups={r.ingredients ?? []} servings={r.servings} />

          <section>
            <h2 className="font-display text-3xl italic text-forest-deep">Method</h2>
            <ol className="mt-6 list-none space-y-6 p-0">
              {(r.instructions ?? []).map((s, i) => (
                <li key={i} id={`step-${i + 1}`} className="grid scroll-mt-24 grid-cols-[auto_minmax(0,1fr)] gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest text-xs font-bold text-cream">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    {s.title ? <p className="font-semibold text-forest-deep">{cleanStepText(s.title)}</p> : null}
                    <p className="text-sm leading-relaxed text-charcoal/75">{cleanStep(s.body)}</p>
                    {s.image_url ? (
                      <img src={cfImage(s.image_url, 1000)} onError={(e) => { if (s.image_url && e.currentTarget.src !== s.image_url) e.currentTarget.src = s.image_url; }} alt={`${r.title} — step ${i + 1}${s.title ? `: ${cleanStepText(s.title)}` : ""}`} loading="lazy" className="mt-3 aspect-[4/3] w-full max-w-md rounded-2xl object-cover" />
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {links ? <PairingCallout heading="Read next" items={links.blogs} /> : null}

        {(r.nutrition ?? []).length ? (
          <section className="mt-14 rounded-[2rem] bg-cream-warm p-8">
            <h2 className="font-display text-2xl italic text-forest-deep">Estimated nutrition per serving</h2>
            <p className="mt-2 text-sm text-charcoal/60">Estimates only. Actual values vary with ingredients, brands, substitutions and portion size.</p>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {(r.nutrition ?? []).map((n) => (
                <div key={n.label}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal/50">{usNutritionLabel(n.label)}</p>
                  <p className="mt-1 font-display text-2xl italic text-forest-deep">{n.value}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {(r.tips ?? []).length ? (
          <section className="mt-12">
            <h2 className="font-display text-2xl italic text-forest-deep">Cooking tips</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-charcoal/75">
              {(r.tips ?? []).map((t, i) => (
                <li key={i} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sage" /><span>{cleanTip(t)}</span></li>
              ))}
            </ul>
          </section>
        ) : null}

        <KitchenNote kind="recipe" />
        <PrintSheet recipe={r} url={`plantedandsimple.com/recipes/${r.slug}`} />

        {links ? <RelatedSection links={links} heading="More recipes you'll love" readLabel="Read next:" hideBlogs /> : null}

        {(related?.products ?? []).length ? (
          <section className="mt-16">
            <h2 className="font-display text-3xl italic text-forest-deep">Goes with</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {(related?.products ?? []).map((p) => (
                <Link
                  key={p.id}
                  to="/shop/$slug"
                  params={{ slug: p.slug }}
                  className="group flex gap-4 rounded-[1.5rem] border border-forest/10 bg-white p-4 transition hover:shadow-[var(--shadow-card)]"
                >
                  <MediaImage src={p.cover_image_url} alt={p.title} ratio="aspect-square" className="w-24 shrink-0 rounded-2xl" />
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-xl italic text-forest-deep">{p.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-charcoal/60">{p.subtitle}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {(related?.recipes ?? []).length ? (
          <section className="mt-16">
            <h2 className="font-display text-3xl italic text-forest-deep">More like this</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              {(related?.recipes ?? []).map((p) => (
                <Link key={p.id} to="/recipes/$slug" params={{ slug: p.slug }} className="group">
                  <MediaImage src={p.image_url} alt={p.title} className="rounded-2xl" />
                  <h3 className="mt-3 font-display text-lg italic text-forest-deep">{p.title}</h3>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
        <ContentEndFunnel source="recipe" />
        <NewsletterPopup />
      </article>
    </SiteLayout>
  );
}
