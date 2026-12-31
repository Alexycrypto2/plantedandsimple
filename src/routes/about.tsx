import { pageHead } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => pageHead("/about", "About PlantedAndSimple | Plant-Based Cookbooks & Meal Planning", "PlantedAndSimple publishes practical high-protein plant-based recipes, digital cookbooks and meal-planning tools for busy weeknights."),
});

const PROMISES = [
  { title: "Whole-food ingredients", body: "Protein from beans, lentils, tofu and tempeh — ingredients available at most grocery stores." },
  { title: "Weeknight-friendly", body: "Clear steps and practical shopping lists, designed for busy evenings." },
  { title: "Planning made easy", body: "Meal plans and grocery lists that reduce guesswork during the week." },
];

function AboutPage() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-5xl px-5 py-10 sm:px-6 md:py-16">
        <div className="rounded-[2rem] bg-cream-warm/70 px-6 py-8 sm:px-10 md:py-12">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-sage">About PlantedAndSimple</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl italic leading-tight text-forest-deep md:text-6xl">Practical plant-based meals, without the overwhelm.</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal/75">
            Filling high-protein meals built around beans, lentils, tofu, tempeh and other accessible ingredients — free recipes and articles, a free recipe guide, and paid digital products including a cookbook, a meal-prep system and a weekly planning kit.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/free" className="inline-flex rounded-full bg-forest px-7 py-3 text-xs font-bold uppercase tracking-[0.2em] text-cream hover:bg-forest-deep">Get the free guide</Link>
            <Link to="/recipes" className="inline-flex rounded-full border border-forest px-7 py-3 text-xs font-bold uppercase tracking-[0.2em] text-forest hover:bg-forest/5">Browse recipes</Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {PROMISES.map((p) => (
            <div key={p.title} className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm">
              <p className="font-display text-xl italic text-forest-deep">{p.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/70">{p.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-forest/10 bg-cream-warm/50 p-6 sm:p-8">
            <h2 className="font-display text-2xl italic text-forest-deep">How recipes are put together</h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal/75">
              Every recipe is checked for clear amounts, sensible steps and realistic timings before it is published. Food images are illustrative and may not show the exact finished dish, so use the ingredient list and method as your guide.
            </p>
          </div>
          <div className="rounded-3xl border border-forest/10 bg-cream-warm/50 p-6 sm:p-8">
            <h2 className="font-display text-2xl italic text-forest-deep">Nutrition, honestly</h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal/75">
              Nutrition and macro values are estimates. Actual values vary with ingredients, brands, substitutions, cooking method and portion size, and they are not medical or dietary advice.
            </p>
          </div>
        </div>

        <div id="how-we-work" className="mt-6 rounded-3xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="font-display text-2xl italic text-forest-deep">Who writes PlantedAndSimple</h2>
          <p className="mt-3 text-sm leading-relaxed text-charcoal/75">
            Recipes and guides are published by the PlantedAndSimple Kitchen, our small editorial team. We write for busy home cooks who want plant-based dinners that are filling, affordable and realistic on a weeknight — built around beans, lentils, tofu, tempeh and other ingredients from a regular grocery store.
          </p>
          <h2 className="mt-6 font-display text-2xl italic text-forest-deep">How we choose and check recipes</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-charcoal/75">
            <li>Every dinner needs a real protein source — beans, lentils, tofu, tempeh, edamame or similar — plus vegetables and enough flavor to make again.</li>
            <li>Amounts, steps and timings are checked for sense before publishing, and roundup lists state how the recipes were chosen.</li>
            <li>We prefer pantry and supermarket ingredients over specialty products, and say so when a recipe needs something less common.</li>
            <li>When we update a page in a meaningful way, the Updated date on the page changes. We do not change dates without changing content.</li>
            <li>Spot a mistake? Email <a className="underline" href="mailto:support@plantedandsimple.com">support@plantedandsimple.com</a> and we will check and fix it.</li>
          </ul>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[2rem] bg-forest px-6 py-8 text-cream sm:px-10 md:flex-row md:items-center">
          <div>
            <p className="font-display text-2xl italic md:text-3xl">Start with the free guide or browse the shop.</p>
            <p className="mt-2 text-sm text-cream/80">Questions about a product or order: <a className="underline" href="mailto:support@plantedandsimple.com">support@plantedandsimple.com</a></p>
          </div>
          <Link to="/shop" className="inline-flex shrink-0 rounded-full bg-cream px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-forest hover:bg-white">Browse the Shop</Link>
        </div>
      </section>
    </SiteLayout>
  );
}
