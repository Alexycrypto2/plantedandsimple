import { pageHead } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import portrait from "@/assets/about-creator-portrait.jpg";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => pageHead("/about", "About PlantedAndSimple | Plant-Based Cookbooks & Meal Planning", "PlantedAndSimple publishes practical plant-based recipes, digital cookbooks and meal-planning tools, with clear disclosure about AI-assisted content and estimated nutrition."),
});

const PROMISES = [
  { title: "Whole-food ingredients", body: "Protein from beans, lentils, tofu and tempeh — ingredients available at most grocery stores." },
  { title: "Weeknight-friendly", body: "Recipes designed for busy evenings, with clear steps and practical shopping lists." },
  { title: "Planning made easy", body: "Meal plans and grocery lists that reduce guesswork during the week." },
];

function AboutPage() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-5xl px-6 py-16 md:py-20">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-sage">About PlantedAndSimple</p>
        <h1 className="mt-3 font-display text-4xl italic text-forest-deep md:text-6xl">Practical plant-based meals, without the overwhelm.</h1>
        <div className="mt-10 grid grid-cols-1 items-center gap-10 md:mt-14 md:grid-cols-2 md:gap-14">
          <figure>
            <div className="overflow-hidden rounded-[2.5rem] border border-forest/10 bg-cream-warm shadow-sm">
              <img src={portrait} alt="Illustrative image of a person holding a tofu and chickpea grain bowl" width={1280} height={1536} className="aspect-[5/6] h-full w-full object-cover" />
            </div>
            <figcaption className="mt-3 text-xs leading-relaxed text-charcoal/55">Illustrative image. It is not presented as a photograph of the site operator or of a specific recipe result.</figcaption>
          </figure>
          <div className="space-y-5 text-base leading-relaxed text-charcoal/75">
            <p>PlantedAndSimple is a digital recipe and meal-planning brand focused on filling meals built around beans, lentils, tofu, tempeh and other accessible ingredients.</p>
            <p>The site publishes free recipes and articles, a free recipe guide, and paid digital products including a cookbook, a meal-prep system and a weekly planning kit.</p>
            <h2 className="font-display text-2xl italic text-forest-deep">How content is made</h2>
            <p>Some recipes, articles, product copy and food images are created or edited with AI assistance. Food images may be illustrative and may not show the exact finished dish. We do not claim that every recipe has been personally cooked, tested or photographed by the operator.</p>
            <p>Nutrition and macro values are estimates. Actual values vary with ingredients, brands, substitutions, cooking method and portion size, and they are not medical or dietary advice.</p>
            <p>Questions about a product or order can be sent to <a className="underline" href="mailto:support@plantedandsimple.com">support@plantedandsimple.com</a>.</p>
          </div>
        </div>
        <div className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {PROMISES.map((p) => (
            <div key={p.title} className="rounded-3xl border border-forest/10 bg-cream-warm/50 p-6">
              <p className="font-display text-xl italic text-forest-deep">{p.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/70">{p.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-16 rounded-[2.5rem] bg-cream-warm/60 p-10 text-center md:p-16">
          <p className="font-display text-2xl italic text-forest-deep md:text-3xl">Start with the free guide or browse the shop.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/shop" className="inline-flex rounded-full bg-forest px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-cream hover:bg-forest-deep">Browse the Shop</Link>
            <Link to="/free" className="inline-flex rounded-full border border-forest px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-forest hover:bg-forest/5">Get the free guide</Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
