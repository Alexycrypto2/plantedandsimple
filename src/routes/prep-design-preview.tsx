import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Archive, ArrowDownRight, ArrowRight, Bell, BookOpen, Check, ChefHat,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Coffee,
  Heart, Home, Leaf, LockKeyhole, Plus, Search, Settings2, ShoppingBasket,
  Snowflake, Sparkles, Star, TrendingUp, User, Utensils, Wallet,
} from "lucide-react";
import { RECIPES } from "@/prep-kit/data/recipes";

export const Route = createFileRoute("/prep-design-preview")({
  head: () => ({ meta: [
    { title: "Meal Prep App Design Preview — Planted & Simple" },
    { name: "description", content: "Explore the proposed premium phone and desktop redesign for every Planted & Simple Meal Prep app screen." },
    { property: "og:title", content: "Meal Prep App Design Preview — Planted & Simple" },
    { property: "og:description", content: "A complete phone and desktop design direction for the Meal Prep System." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PrepDesignPreview,
});

const pages = [
  { id: "home", label: "Home", group: "Everyday" },
  { id: "planner", label: "Weekly planner", group: "Everyday" },
  { id: "recipes", label: "Recipe library", group: "Everyday" },
  { id: "recipe", label: "Recipe detail", group: "Everyday" },
  { id: "cook", label: "Cooking mode", group: "Everyday" },
  { id: "grocery", label: "Grocery list", group: "Everyday" },
  { id: "prep", label: "Prep day", group: "Everyday" },
  { id: "profile", label: "Profile", group: "Your kitchen" },
  { id: "account", label: "Account settings", group: "Your kitchen" },
  { id: "preferences", label: "Preferences", group: "Your kitchen" },
  { id: "notifications", label: "Notifications", group: "Your kitchen" },
  { id: "budget", label: "Budget & spending", group: "Your kitchen" },
  { id: "favourites", label: "Favourites", group: "Your kitchen" },
  { id: "pantry", label: "Pantry", group: "Your kitchen" },
  { id: "freezer", label: "Freezer", group: "Your kitchen" },
  { id: "weeks", label: "Saved weeks", group: "Your kitchen" },
  { id: "guides", label: "Guides & smoothies", group: "Your kitchen" },
  { id: "onboarding", label: "First-time setup", group: "Your kitchen" },
  { id: "password", label: "Password & security", group: "Your kitchen" },
] as const;

type PageId = (typeof pages)[number]["id"];
type DeviceMode = "both" | "phone" | "computer";
const recipes = RECIPES;
const mainRecipe = recipes.find((r) => r.category === "dinner") ?? recipes[0]!;
const breakfastRecipe = recipes.find((r) => r.category === "breakfast") ?? mainRecipe;
const otherRecipes = recipes.filter((r) => r.id !== mainRecipe.id).slice(0, 5);
const displayName = (title: string) => title.replace(/,.*$/, "");

function PrepDesignPreview() {
  const [active, setActive] = useState<PageId>("home");
  const [device, setDevice] = useState<DeviceMode>("both");
  const selected = pages.find((page) => page.id === active) ?? pages[0]!;

  return (
    <main className="prep-design-preview min-h-screen bg-prep-canvas text-prep-ink">
      <header className="border-b border-prep-line bg-prep-surface/90 px-4 py-4 backdrop-blur md:px-8">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-prep-forest text-prep-surface shadow-sm"><Leaf className="h-5 w-5" /></span>
            <div>
              <p className="font-display text-xl font-bold leading-none text-prep-deep">Planted & Simple</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[.2em] text-prep-muted">Meal Prep System · visual direction</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-prep-line bg-prep-canvas p-1" aria-label="Choose preview device">
            {(["both", "phone", "computer"] as const).map((value) => (
              <button key={value} type="button" onClick={() => setDevice(value)} aria-pressed={device === value}
                className={`rounded-full px-3 py-2 text-xs font-bold transition ${device === value ? "bg-prep-forest text-prep-surface shadow-sm" : "text-prep-muted hover:text-prep-deep"}`}>
                {value === "both" ? "Both" : value === "phone" ? "Phone" : "Computer"}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1500px] gap-5 px-4 py-5 md:px-8 md:py-8 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-5 lg:self-start">
          <div className="mb-3 flex items-end justify-between px-1">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-prep-brass">Design preview</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-prep-deep">Every screen</h1>
            </div>
            <span className="rounded-full bg-prep-soft px-2.5 py-1 text-[10px] font-bold text-prep-forest">19 views</span>
          </div>
          <nav aria-label="Choose a screen" className="flex gap-2 overflow-x-auto pb-2 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
            {["Everyday", "Your kitchen"].map((group) => (
              <div key={group} className="contents lg:block">
                <p className="hidden px-3 pb-1 pt-4 text-[10px] font-extrabold uppercase tracking-[.18em] text-prep-muted lg:block">{group}</p>
                {pages.filter((page) => page.group === group).map((page) => (
                  <button key={page.id} type="button" onClick={() => setActive(page.id)} aria-current={active === page.id ? "page" : undefined}
                    className={`shrink-0 rounded-full px-3.5 py-2.5 text-left text-xs font-semibold transition lg:flex lg:w-full lg:items-center lg:gap-2.5 lg:rounded-xl ${active === page.id ? "bg-prep-forest text-prep-surface shadow-sm" : "border border-prep-line bg-prep-surface/70 text-prep-muted hover:border-prep-brass/50 hover:text-prep-deep lg:border-transparent lg:bg-transparent"}`}>
                    <span className={`hidden h-1.5 w-1.5 rounded-full lg:block ${active === page.id ? "bg-prep-brass" : "bg-prep-line"}`} />{page.label}
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="mt-5 hidden rounded-2xl border border-prep-line bg-prep-surface p-4 lg:block">
            <p className="flex items-center gap-2 text-xs font-bold text-prep-deep"><Sparkles className="h-4 w-4 text-prep-brass" /> Visual concept only</p>
            <p className="mt-2 text-xs leading-relaxed text-prep-muted">These are static design mockups for review. Your current app remains unchanged.</p>
          </div>
        </aside>

        <section className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-prep-brass">{selected.group}</p>
              <h2 className="mt-1 font-display text-3xl font-bold text-prep-deep md:text-4xl">{selected.label}</h2>
            </div>
            <div className="hidden items-center gap-2 text-xs font-semibold text-prep-muted sm:flex">
              <span className="h-2 w-2 rounded-full bg-prep-brass" /> Warm linen · evergreen · brushed brass
            </div>
          </div>
          <div className={`grid items-start gap-5 ${device === "both" ? "lg:grid-cols-[minmax(0,1.65fr)_minmax(255px,.75fr)]" : "grid-cols-1"}`}>
            {device !== "phone" && (
              <div className={device === "both" ? "hidden lg:block" : "block"}>
                <DeviceLabel title="Desktop" detail="Wide kitchen workspace · 1440 px" />
                <DesktopMockup page={active} />
              </div>
            )}
            {device !== "computer" && (
              <div className="mx-auto w-full max-w-[390px]">
                <DeviceLabel title="Phone" detail="One-handed kitchen view · 390 px" />
                <PhoneMockup page={active} />
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-prep-line bg-prep-surface px-4 py-3">
            <button type="button" onClick={() => { const i = pages.findIndex((page) => page.id === active); setActive(pages[(i + pages.length - 1) % pages.length]!.id); }} className="flex items-center gap-1 text-xs font-bold text-prep-forest"><ChevronLeft className="h-4 w-4" /> Previous</button>
            <p className="text-center text-[11px] font-semibold text-prep-muted">{pages.findIndex((page) => page.id === active) + 1} of {pages.length} screens</p>
            <button type="button" onClick={() => { const i = pages.findIndex((page) => page.id === active); setActive(pages[(i + 1) % pages.length]!.id); }} className="flex items-center gap-1 text-xs font-bold text-prep-forest">Next <ChevronRight className="h-4 w-4" /></button>
          </div>
        </section>
      </div>
    </main>
  );
}

function DeviceLabel({ title, detail }: { title: string; detail: string }) {
  return <div className="mb-2 flex items-center justify-between gap-2 px-1"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-prep-deep">{title}</p><p className="text-[10px] font-semibold text-prep-muted">{detail}</p></div>;
}

function DesktopMockup({ page }: { page: PageId }) {
  const items = [
    ["home", "Home", Home], ["planner", "Planner", CalendarMark], ["recipes", "Recipes", BookOpen],
    ["grocery", "Grocery", ShoppingBasket], ["prep", "Prep day", ChefHat], ["profile", "Profile", User],
  ] as const;
  return (
    <div className="overflow-hidden rounded-[1.4rem] border-[7px] border-prep-deep bg-prep-deep p-1 shadow-[0_24px_70px_-28px_var(--prep-deep)]">
      <div className="flex h-7 items-center gap-1.5 rounded-t-lg bg-prep-deep px-3"><span className="h-2 w-2 rounded-full bg-prep-brass/80" /><span className="h-2 w-2 rounded-full bg-prep-surface/35" /><span className="h-2 w-2 rounded-full bg-prep-surface/20" /><span className="ml-3 h-3.5 w-1/3 rounded-full bg-prep-surface/10" /></div>
      <div className="flex h-[590px] overflow-hidden rounded-b-lg bg-prep-canvas">
        <aside className="flex w-[150px] shrink-0 flex-col bg-prep-deep px-3 py-4 text-prep-surface">
          <BrandMark compact />
          <p className="mb-2 mt-7 px-2 text-[8px] font-extrabold uppercase tracking-[.2em] text-prep-surface/40">Kitchen</p>
          <nav className="space-y-1">
            {items.map(([id, label, Icon]) => <div key={id} className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[10px] font-semibold ${page === id ? "bg-prep-surface text-prep-deep shadow-sm" : "text-prep-surface/65"}`}><Icon className="h-3.5 w-3.5" />{label}</div>)}
          </nav>
          <div className="mt-auto rounded-xl border border-prep-surface/15 bg-prep-surface/5 p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-prep-brass">This week</p><p className="mt-1 font-display text-lg">18 meals</p><div className="mt-2 h-1 rounded-full bg-prep-surface/15"><div className="h-full w-2/3 rounded-full bg-prep-brass" /></div></div>
          <div className="mt-3 flex items-center gap-2 border-t border-prep-surface/10 pt-3"><span className="grid h-7 w-7 place-items-center rounded-full bg-prep-brass/25 text-[9px] font-bold text-prep-surface">M</span><span className="text-[9px] font-semibold">Maya's kitchen</span></div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-prep-line bg-prep-surface px-4"><div className="flex items-center gap-2 text-[9px] text-prep-muted"><span className="h-1.5 w-1.5 rounded-full bg-prep-brass" /> Your kitchen · {labelFor(page)}</div><div className="flex items-center gap-3"><Search className="h-3.5 w-3.5 text-prep-muted" /><Bell className="h-3.5 w-3.5 text-prep-muted" /><span className="grid h-6 w-6 place-items-center rounded-full bg-prep-soft text-[8px] font-bold text-prep-forest">M</span></div></div>
          <div className="min-w-0 flex-1 overflow-hidden p-4"><Screen page={page} compact={false} /></div>
        </div>
      </div>
    </div>
  );
}

function PhoneMockup({ page }: { page: PageId }) {
  return (
    <div className="rounded-[2.4rem] border-[7px] border-prep-deep bg-prep-deep p-1.5 shadow-[0_28px_70px_-25px_var(--prep-deep)]">
      <div className="relative h-[680px] overflow-hidden rounded-[1.8rem] bg-prep-canvas">
        <div className="absolute left-1/2 top-1 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-prep-deep" />
        <div className="flex h-7 items-center justify-between px-4 pt-1 text-[9px] font-extrabold text-prep-ink"><span>9:41</span><span>●●●  ▰</span></div>
        <header className="flex h-11 items-center justify-between border-b border-prep-line/80 bg-prep-surface/85 px-3">
          <BrandMark compact />
          <div className="flex items-center gap-2"><Bell className="h-3.5 w-3.5 text-prep-muted" /><span className="grid h-6 w-6 place-items-center rounded-full bg-prep-forest text-[8px] font-bold text-prep-surface">M</span></div>
        </header>
        <div className="h-[574px] overflow-hidden px-3 py-3"><Screen page={page} compact /></div>
        <nav className="absolute inset-x-0 bottom-0 flex h-[53px] items-center justify-around border-t border-prep-line bg-prep-surface/95 px-1 backdrop-blur">
          {[["Home", Home], ["Plan", CalendarMark], ["Recipes", BookOpen], ["Shop", ShoppingBasket], ["Profile", User]].map(([label, Icon]) => {
            const text = label as string;
            const isOn = (text === "Home" && page === "home") || (text === "Plan" && page === "planner") || (text === "Recipes" && ["recipes", "recipe", "cook"].includes(page)) || (text === "Shop" && page === "grocery") || (text === "Profile" && ["profile", "account", "preferences", "notifications", "budget", "favourites", "pantry", "freezer", "weeks", "guides", "onboarding", "password"].includes(page));
            const IconComponent = Icon as typeof Home;
            return <div key={text} className={`flex min-w-10 flex-col items-center gap-0.5 rounded-xl px-2 py-1 ${isOn ? "bg-prep-forest text-prep-surface" : "text-prep-muted"}`}><IconComponent className="h-3.5 w-3.5" /><span className="text-[7px] font-bold">{text}</span></div>;
          })}
        </nav>
      </div>
    </div>
  );
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return <div className="flex items-center gap-1.5"><span className="grid h-6 w-6 place-items-center rounded-lg bg-prep-brass text-prep-deep"><Leaf className="h-3.5 w-3.5" /></span><span className={`font-display font-bold leading-none ${compact ? "text-[11px]" : "text-base"}`}>Planted<span className="text-prep-brass">&</span>Simple</span></div>;
}

function CalendarMark({ className }: { className?: string }) { return <span className={`grid place-items-center rounded-sm border border-current text-[8px] font-black leading-none ${className ?? "h-3.5 w-3.5"}`}>7</span>; }

function labelFor(page: PageId) { return pages.find((item) => item.id === page)?.label ?? "Your kitchen"; }

function Screen({ page, compact }: { page: PageId; compact: boolean }) {
  const titleClass = compact ? "font-display text-[22px] font-bold leading-[1.05] text-prep-deep" : "font-display text-[25px] font-bold leading-[1.05] text-prep-deep";
  const subClass = "mt-1 text-[9px] leading-relaxed text-prep-muted";
  const card = "rounded-xl border border-prep-line bg-prep-surface";
  const header = (eyebrow: string, title: string, subtitle?: string) => <div className="mb-3"><p className="text-[7px] font-extrabold uppercase tracking-[.2em] text-prep-brass">{eyebrow}</p><h3 className={`${titleClass} mt-1`}>{title}</h3>{subtitle && <p className={subClass}>{subtitle}</p>}</div>;
  const button = (text: string) => <span className="inline-flex items-center gap-1 rounded-full bg-prep-forest px-3 py-1.5 text-[8px] font-bold text-prep-surface">{text}<ArrowRight className="h-3 w-3" /></span>;

  if (page === "home") return <div className="space-y-3">
    <div className="flex items-end justify-between">{header("MONDAY · YOUR KITCHEN", "Good morning, Maya", "A calmer week starts right here.")}<span className="mb-1 hidden rounded-full border border-prep-line px-2 py-1 text-[8px] font-bold text-prep-muted sm:block">Week of Oct 14</span></div>
    <section className="relative h-[125px] overflow-hidden rounded-xl bg-prep-deep">
      <img src={mainRecipe.image} alt={mainRecipe.title} width={480} height={300} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover opacity-65" />
      <div className="absolute inset-0 bg-linear-to-r from-prep-deep/95 via-prep-deep/60 to-transparent" />
      <div className="relative flex h-full flex-col justify-center p-3 text-prep-surface"><span className="text-[7px] font-extrabold uppercase tracking-[.2em] text-prep-brass">Your week, beautifully planned</span><p className="mt-1 max-w-[75%] font-display text-xl font-bold leading-tight">A little more ease.<br />A lot more good food.</p><span className="mt-2 inline-flex w-fit items-center gap-1 text-[8px] font-bold">Open this week <ArrowRight className="h-3 w-3" /></span></div>
    </section>
    <div className="grid grid-cols-3 gap-2">{[["18", "meals planned"], ["92g", "protein / day"], ["$68", "grocery estimate"]].map(([value, name]) => <div key={name} className={`${card} p-2`}><p className="font-display text-lg font-bold text-prep-deep">{value}</p><p className="text-[7px] font-semibold text-prep-muted">{name}</p></div>)}</div>
    <section className={`${card} p-2.5`}><div className="mb-2 flex items-center justify-between"><p className="text-[9px] font-bold text-prep-deep">Today at a glance</p><span className="text-[7px] font-bold text-prep-brass">Monday · 14</span></div><MealLine recipe={breakfastRecipe} slot="Breakfast" /></section>
    <section className="flex items-center justify-between rounded-xl bg-prep-soft p-2.5"><div><p className="text-[8px] font-bold text-prep-deep">Your Sunday prep is ready</p><p className="mt-0.5 text-[7px] text-prep-muted">5 recipes · about 1 hr 40 min</p></div>{button("Continue")}</section>
  </div>;

  if (page === "planner") return <div className="space-y-3">
    {header("YOUR WEEK · OCT 14–20", "Weekly planner", "A thoughtful plan, built around your week.")}
    <div className="flex items-center justify-between gap-2"><div className="flex gap-1">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={`${d}${i}`} className={`grid h-7 w-7 place-items-center rounded-full text-[8px] font-bold ${i === 0 ? "bg-prep-forest text-prep-surface" : "border border-prep-line bg-prep-surface text-prep-muted"}`}>{d}</div>)}</div><span className="rounded-full bg-prep-soft px-2 py-1 text-[7px] font-bold text-prep-forest">18 meals</span></div>
    <div className="grid grid-cols-2 gap-2">{[breakfastRecipe, mainRecipe, ...otherRecipes.slice(0, 2)].map((recipe, i) => <div key={recipe.id} className={`${card} overflow-hidden`}><img src={recipe.image} alt={recipe.title} width={220} height={130} loading="lazy" className="h-16 w-full object-cover" /><div className="p-2"><p className="text-[7px] font-extrabold uppercase tracking-wider text-prep-brass">{["Breakfast", "Dinner", "Lunch", "Snack"][i]}</p><p className="mt-0.5 line-clamp-2 text-[9px] font-bold leading-tight text-prep-deep">{displayName(recipe.title)}</p><p className="mt-1 text-[7px] text-prep-muted">{recipe.totalMinutes} min · {recipe.nutrition.protein}g protein</p></div></div>)}</div>
    <div className="flex items-center justify-between rounded-xl border border-prep-line bg-prep-surface px-2.5 py-2"><span className="text-[8px] font-bold text-prep-deep">Protein planned today</span><span className="font-display text-sm font-bold text-prep-forest">92g <span className="font-sans text-[7px] text-prep-muted">of 100g</span></span></div>
    <div className="flex gap-1.5">{button("Suggest my week")}<span className="rounded-full border border-prep-line px-3 py-1.5 text-[8px] font-bold text-prep-forest">Cookbook weeks</span></div>
  </div>;

  if (page === "recipes" || page === "favourites") return <div className="space-y-3">
    {header(page === "favourites" ? "YOUR SAVED COLLECTION" : "THE RECIPE LIBRARY", page === "favourites" ? "Favourites" : "Recipes worth repeating", page === "favourites" ? "Your most-loved plant-based meals." : "Good food, ready for the week ahead.")}
    <div className="flex items-center gap-2 rounded-full border border-prep-line bg-prep-surface px-3 py-2 text-[8px] text-prep-muted"><Search className="h-3 w-3" /> Search recipes or ingredients <span className="ml-auto rounded-full bg-prep-soft px-2 py-1 font-bold text-prep-forest">Filter</span></div>
    <div className="flex gap-1.5 overflow-hidden">{["All recipes", "Breakfast", "Dinner", "High protein"].map((x, i) => <span key={x} className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[7px] font-bold ${i === 0 ? "bg-prep-forest text-prep-surface" : "border border-prep-line bg-prep-surface text-prep-muted"}`}>{x}</span>)}</div>
    <div className="grid grid-cols-2 gap-2">{[mainRecipe, breakfastRecipe, ...otherRecipes.slice(0, 2)].map((recipe, i) => <article key={recipe.id} className={`${card} overflow-hidden`}><div className="relative"><img src={recipe.image} alt={recipe.title} width={260} height={180} loading="lazy" className="h-[74px] w-full object-cover" /><span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-prep-surface/90 text-prep-forest"><Heart className="h-2.5 w-2.5 fill-current" /></span></div><div className="p-2"><p className="line-clamp-2 min-h-6 text-[8px] font-bold leading-tight text-prep-deep">{displayName(recipe.title)}</p><p className="mt-1 text-[7px] text-prep-muted">{recipe.totalMinutes} min <span className="mx-1 text-prep-brass">·</span> {recipe.nutrition.protein}g protein</p></div></article>)}</div>
  </div>;

  if (page === "recipe" || page === "cook") return <div className="space-y-3">
    {page === "cook" ? <div className="flex items-center justify-between">{header("COOKING MODE · STEP 3 OF 6", "Let’s make dinner", "Sticky sesame tofu with broccoli.")}<span className="grid h-7 w-7 place-items-center rounded-full border border-prep-line text-prep-muted"><CircleHelp className="h-3.5 w-3.5" /></span></div> : header("DINNER · HIGH PROTEIN", displayName(mainRecipe.title), "Golden, savoury, and made for an easier week.")}
    <div className="relative overflow-hidden rounded-xl"><img src={mainRecipe.image} alt={mainRecipe.title} width={500} height={300} fetchPriority="high" className="h-[105px] w-full object-cover" />{page === "cook" && <span className="absolute bottom-2 left-2 rounded-full bg-prep-surface/90 px-2 py-1 text-[8px] font-bold text-prep-deep">Step 3 of 6</span>}</div>
    {page === "recipe" ? <><div className="grid grid-cols-4 divide-x divide-prep-line rounded-xl border border-prep-line bg-prep-surface py-2 text-center">{[["PREP", "10 min"], ["COOK", "18 min"], ["SERVES", "4"], ["PROTEIN", "32g"]].map(([a, b]) => <div key={a}><p className="text-[6px] font-extrabold tracking-wider text-prep-muted">{a}</p><p className="mt-1 text-[8px] font-bold text-prep-deep">{b}</p></div>)}</div><section className={`${card} p-2.5`}><p className="text-[9px] font-bold text-prep-deep">Ingredients <span className="text-prep-muted">· 4 servings</span></p>{["Extra-firm tofu", "Broccoli florets", "Tamari", "Maple syrup"].map((x, i) => <div key={x} className="flex items-center justify-between border-b border-prep-line py-1.5 text-[8px]"><span className="text-prep-ink">{x}</span><span className="text-prep-muted">{["14 oz", "2 cups", "2 tbsp", "1 tbsp"][i]}</span></div>)}</section>{button("Start cooking")}</> : <><div className={`${card} p-3`}><p className="text-[7px] font-extrabold uppercase tracking-[.18em] text-prep-brass">Step 3</p><p className="mt-1 font-display text-lg font-bold leading-tight text-prep-deep">Make the glossy sesame sauce</p><p className="mt-1.5 text-[8px] leading-relaxed text-prep-muted">Whisk tamari, maple, rice vinegar and toasted sesame oil until smooth.</p></div><div className="flex items-center justify-between rounded-xl bg-prep-deep p-2.5 text-prep-surface"><span className="flex items-center gap-2 text-[8px] font-bold"><Clock3 className="h-3.5 w-3.5 text-prep-brass" /> Sauce timer</span><span className="font-display text-xl font-bold">02:00</span><span className="rounded-full bg-prep-brass px-2 py-1 text-[7px] font-bold text-prep-deep">Start</span></div><div className="flex justify-between"><span className="rounded-full border border-prep-line px-3 py-1.5 text-[8px] font-bold text-prep-muted">Back</span>{button("Next step")}</div></>}
  </div>;

  if (page === "grocery") return <div className="space-y-3">
    {header("YOUR SHOPPING LIST", "Grocery list", "Everything for the week, gathered in one place.")}
    <section className="rounded-xl bg-prep-deep p-3 text-prep-surface"><div className="flex items-center justify-between"><div><p className="text-[7px] font-bold uppercase tracking-[.18em] text-prep-brass">Estimated this week</p><p className="mt-1 font-display text-2xl font-bold">$68.40</p></div><div className="text-right"><p className="text-[7px] text-prep-surface/65">Your budget</p><p className="mt-1 text-[9px] font-bold">$85.00</p></div></div><div className="mt-2 h-1 rounded-full bg-prep-surface/15"><div className="h-full w-4/5 rounded-full bg-prep-brass" /></div></section>
    <div className="flex items-center justify-between"><span className="text-[8px] font-bold text-prep-deep">Produce <span className="text-prep-muted">· 5 items</span></span><ChevronDown className="h-3 w-3 text-prep-muted" /></div>
    <section className={`${card} divide-y divide-prep-line px-2.5`}>{["Baby spinach", "Avocados", "Red bell peppers", "Broccoli florets", "Limes"].map((x, i) => <div key={x} className="flex items-center gap-2 py-2"><span className={`grid h-3.5 w-3.5 place-items-center rounded-full border ${i < 2 ? "border-prep-forest bg-prep-forest text-prep-surface" : "border-prep-line"}`}>{i < 2 && <Check className="h-2.5 w-2.5" />}</span><span className={`flex-1 text-[8px] font-semibold ${i < 2 ? "text-prep-muted line-through" : "text-prep-deep"}`}>{x}</span><span className="text-[7px] text-prep-muted">{["5 oz", "2", "3", "1 head", "2"][i]}</span></div>)}</section>
    <div className="flex items-center justify-between rounded-xl border border-prep-line bg-prep-surface px-3 py-2"><span className="text-[8px] font-bold text-prep-deep">12 of 26 items left</span><span className="text-[8px] font-bold text-prep-forest">Share list ↗</span></div>
  </div>;

  if (page === "prep") return <div className="space-y-3">
    {header("SUNDAY · YOUR PREP DAY", "A calm hour in the kitchen", "Do a little now. Thank yourself all week.")}
    <div className="flex items-center justify-between rounded-xl bg-prep-deep p-3 text-prep-surface"><div><p className="text-[7px] font-bold uppercase tracking-[.16em] text-prep-brass">Kitchen session</p><p className="mt-1 font-display text-lg font-bold">1 hr 42 min</p><p className="mt-0.5 text-[7px] text-prep-surface/65">5 recipes · 12 prep tasks</p></div><div className="grid h-10 w-10 place-items-center rounded-full border-2 border-prep-brass text-[8px] font-bold">42%</div></div>
    <div className="relative space-y-2 before:absolute before:bottom-4 before:left-[9px] before:top-4 before:w-px before:bg-prep-line">{[["9:00", "Roast the vegetables", "18 min · oven"], ["9:20", "Simmer lentil bolognese", "35 min · stovetop"], ["9:35", "Blend the breakfast smoothie packs", "10 min · counter"]].map(([time, title, detail], i) => <div key={title} className="relative flex gap-2.5"><span className={`z-10 mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${i === 0 ? "border-prep-forest bg-prep-forest text-prep-surface" : "border-prep-line bg-prep-surface text-prep-muted"}`}>{i === 0 ? <Check className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-prep-brass" />}</span><div className={`${card} flex-1 p-2`}><p className="text-[7px] font-bold text-prep-brass">{time}</p><p className="mt-0.5 text-[8px] font-bold text-prep-deep">{title}</p><p className="mt-0.5 text-[7px] text-prep-muted">{detail}</p></div></div>)}</div>
    {button("Resume prep")}
  </div>;

  if (page === "profile") return <div className="space-y-3">
    <div className="flex flex-col items-center text-center">{header("YOUR KITCHEN", "A little progress adds up", "Maya · cooking simply, eating well")}</div>
    <div className="flex items-center gap-3 rounded-xl bg-prep-deep p-3 text-prep-surface"><span className="grid h-12 w-12 place-items-center rounded-full border-2 border-prep-brass bg-prep-forest font-display text-xl font-bold">M</span><div className="min-w-0 flex-1"><p className="font-display text-lg font-bold">Maya’s kitchen</p><p className="text-[7px] text-prep-surface/65">Your plans, recipes & kitchen notes</p></div><span className="rounded-full bg-prep-brass/20 px-2 py-1 text-[7px] font-bold text-prep-brass">3 badges</span></div>
    <div className="grid grid-cols-3 gap-2">{[["18", "meals planned"], ["12", "recipes saved"], ["4", "weeks kept"]].map(([n, l]) => <div key={l} className={`${card} p-2 text-center`}><p className="font-display text-lg font-bold text-prep-forest">{n}</p><p className="text-[7px] text-prep-muted">{l}</p></div>)}</div>
    <section className={`${card} divide-y divide-prep-line`}>{[[Settings2, "Preferences", "Goals, servings & prep day"], [Wallet, "Budget & spending", "Your weekly grocery picture"], [Bell, "Notifications", "Reminders & quiet hours"], [Heart, "Favourites", "Recipes you love"]].map(([Icon, name, sub]) => { const I = Icon as typeof User; return <div key={name as string} className="flex items-center gap-2.5 px-2.5 py-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-prep-soft text-prep-forest"><I className="h-3.5 w-3.5" /></span><span className="min-w-0 flex-1"><span className="block text-[8px] font-bold text-prep-deep">{name as string}</span><span className="block text-[7px] text-prep-muted">{sub as string}</span></span><ChevronRight className="h-3 w-3 text-prep-muted" /></div>; })}</section>
  </div>;

  if (page === "account") return <SettingsScreen header={header} card={card} title="Account settings" eyebrow="YOUR ACCOUNT" subtitle="Your profile, just the way you like it." rows={[["Name", "Maya Green"], ["Email", "maya@example.com"], ["Profile photo", "Add a personal touch"]]} action="Save changes" />;
  if (page === "password") return <SettingsScreen header={header} card={card} title="Password & security" eyebrow="ACCOUNT SECURITY" subtitle="A little peace of mind for your kitchen." rows={[["Current password", "••••••••••"], ["New password", "At least 8 characters"], ["Confirm password", "Enter it once more"]]} action="Update password" />;

  if (page === "preferences") return <div className="space-y-3">{header("MAKE IT YOURS", "Your food, your way", "We’ll shape the week around what matters to you.")}<section className={`${card} p-2.5`}><p className="text-[8px] font-bold text-prep-deep">Your main goal</p><div className="mt-2 grid grid-cols-2 gap-1.5">{[["⚡", "Save time"], ["✦", "More protein"], ["♡", "Eat on a budget"], ["✿", "More variety"]].map(([icon, text], i) => <div key={text} className={`rounded-lg border p-2 ${i === 1 ? "border-prep-brass bg-prep-soft" : "border-prep-line"}`}><span className="text-[10px]">{icon}</span><p className="mt-1 text-[7px] font-bold text-prep-deep">{text}</p></div>)}</div></section><div className="grid grid-cols-2 gap-2"><div className={`${card} p-2.5`}><p className="text-[7px] font-bold text-prep-muted">COOKING FOR</p><p className="mt-1 font-display text-xl font-bold text-prep-deep">2 people</p></div><div className={`${card} p-2.5`}><p className="text-[7px] font-bold text-prep-muted">PREP DAY</p><p className="mt-1 font-display text-xl font-bold text-prep-deep">Sunday</p></div></div><section className={`${card} p-2.5`}><p className="text-[8px] font-bold text-prep-deep">Always leave out</p><div className="mt-2 flex flex-wrap gap-1.5">{["Peanuts", "Mushrooms", "+ Add an allergy"].map((x) => <span key={x} className="rounded-full bg-prep-soft px-2 py-1 text-[7px] font-bold text-prep-forest">{x}</span>)}</div></section>{button("Save preferences")}</div>;

  if (page === "notifications") return <div className="space-y-3">{header("A GENTLE NUDGE, WHEN YOU WANT IT", "Reminders", "A little help, never a noisy kitchen.")}<section className={`${card} divide-y divide-prep-line`}>{[["Meal reminders", "A nudge when it’s time to cook", true], ["Weekly plan ready", "Your week at a glance", true], ["Badge & streak updates", "Celebrate your progress", false], ["New seasonal recipes", "Fresh ideas for your kitchen", false]].map(([title, sub, on]) => <div key={title as string} className="flex items-center gap-2 px-2.5 py-2"><span className="min-w-0 flex-1"><span className="block text-[8px] font-bold text-prep-deep">{title as string}</span><span className="block text-[7px] text-prep-muted">{sub as string}</span></span><span className={`h-4 w-7 rounded-full p-0.5 ${on ? "bg-prep-forest" : "bg-prep-line"}`}><span className={`block h-3 w-3 rounded-full bg-prep-surface transition ${on ? "ml-auto" : ""}`} /></span></div>)}</section><section className={`${card} p-2.5`}><p className="text-[8px] font-bold text-prep-deep">Quiet hours</p><p className="mt-1 text-[7px] text-prep-muted">Keep the kitchen calm between these times.</p><div className="mt-2 flex items-center justify-between rounded-lg bg-prep-canvas px-2 py-2 text-[8px] font-bold text-prep-deep"><span>9:00 PM</span><span className="text-prep-muted">to</span><span>8:00 AM</span></div></section>{button("Save settings")}</div>;

  if (page === "budget") return <div className="space-y-3">{header("A CLEARER VIEW OF THE WEEK", "Budget & spending", "A helpful estimate before you head to the store.")}<section className="rounded-xl bg-prep-deep p-3 text-prep-surface"><div className="flex items-center justify-between"><div><p className="text-[7px] font-bold uppercase tracking-wider text-prep-brass">Estimated groceries</p><p className="font-display text-2xl font-bold">$68.40</p><p className="text-[7px] text-prep-surface/65">of your $85 weekly budget</p></div><div className="relative grid h-14 w-14 place-items-center rounded-full border-[5px] border-prep-brass/80 text-center"><span className="font-display text-sm font-bold">80%</span></div></div><div className="mt-2 h-1 rounded-full bg-prep-surface/15"><div className="h-full w-4/5 rounded-full bg-prep-brass" /></div></section><section className={`${card} p-2.5`}><p className="text-[8px] font-bold text-prep-deep">Where your budget goes</p>{[["Produce", 35], ["Plant proteins", 26], ["Pantry staples", 18], ["Everything else", 21]].map(([name, percent]) => <div key={name as string} className="mt-2 grid grid-cols-[75px_1fr_25px] items-center gap-2 text-[7px]"><span className="font-semibold text-prep-muted">{name as string}</span><span className="h-1.5 overflow-hidden rounded-full bg-prep-soft"><span className="block h-full rounded-full bg-prep-forest" style={{ width: `${percent}%` }} /></span><span className="text-right font-bold text-prep-deep">{percent as number}%</span></div>)}</section><div className="grid grid-cols-2 gap-2"><div className={`${card} p-2`}><p className="text-[7px] text-prep-muted">LEFT THIS WEEK</p><p className="mt-1 font-display text-lg font-bold text-prep-forest">$16.60</p></div><div className={`${card} p-2`}><p className="text-[7px] text-prep-muted">EST. PER MEAL</p><p className="mt-1 font-display text-lg font-bold text-prep-forest">$3.80</p></div></div></div>;

  if (page === "pantry") return <div className="space-y-3">{header("MY KITCHEN SHELF", "Pantry", "Use what you have. Buy only what you need.")}<div className="flex items-center gap-2 rounded-full border border-prep-line bg-prep-surface px-3 py-2 text-[8px] text-prep-muted"><Plus className="h-3 w-3" /> Add an ingredient <span className="ml-auto rounded-full bg-prep-forest px-2 py-1 font-bold text-prep-surface">Add</span></div><section className={`${card} p-2.5`}><div className="flex items-center justify-between"><p className="text-[8px] font-bold text-prep-deep">On your shelf</p><span className="text-[7px] font-bold text-prep-brass">12 ingredients</span></div><div className="mt-2 flex flex-wrap gap-1.5">{["Rolled oats", "Brown rice", "Chickpeas", "Olive oil", "Tahini", "Quinoa", "Black beans", "Maple syrup"].map((x) => <span key={x} className="rounded-full border border-prep-line bg-prep-canvas px-2 py-1 text-[7px] font-semibold text-prep-deep">{x}</span>)}</div></section><p className="text-[8px] font-bold text-prep-deep">Good things you can make</p>{[breakfastRecipe, mainRecipe].map((r) => <div key={r.id} className={`${card} flex items-center gap-2 overflow-hidden p-1.5`}><img src={r.image} alt={r.title} width={120} height={90} loading="lazy" className="h-12 w-14 rounded-lg object-cover" /><div className="min-w-0 flex-1"><p className="line-clamp-1 text-[8px] font-bold text-prep-deep">{displayName(r.title)}</p><p className="mt-1 text-[7px] text-prep-muted">Most ingredients already in your pantry</p></div><ArrowRight className="mr-1 h-3 w-3 text-prep-forest" /></div>)}</div>;

  if (page === "freezer") return <div className="space-y-3">{header("READY FOR ANOTHER DAY", "Freezer", "A little future-you will be glad you did.")}<div className="grid grid-cols-2 gap-2">{[["6", "portions tucked away"], ["3", "recipes ready"]].map(([n, label]) => <div key={label} className={`${card} p-2.5`}><p className="font-display text-xl font-bold text-prep-forest">{n}</p><p className="text-[7px] text-prep-muted">{label}</p></div>)}</div><p className="text-[8px] font-bold text-prep-deep">In the freezer</p>{[mainRecipe, breakfastRecipe].map((r, i) => <div key={r.id} className={`${card} flex items-center gap-2 p-2`}><img src={r.image} alt={r.title} width={120} height={100} loading="lazy" className="h-12 w-14 rounded-lg object-cover" /><div className="min-w-0 flex-1"><p className="line-clamp-1 text-[8px] font-bold text-prep-deep">{displayName(r.title)}</p><p className="mt-1 text-[7px] text-prep-muted">{i === 0 ? "2 portions · freeze by Oct 18" : "4 burritos · freeze by Oct 20"}</p></div><Snowflake className="h-3.5 w-3.5 text-prep-forest" /></div>)}<div className="flex items-start gap-2 rounded-xl bg-prep-soft p-2.5"><Snowflake className="mt-0.5 h-3.5 w-3.5 text-prep-forest" /><p className="text-[7px] leading-relaxed text-prep-muted"><b className="text-prep-deep">Little reminder:</b> move tomorrow’s lunch to the fridge tonight.</p></div></div>;

  if (page === "weeks") return <div className="space-y-3">{header("YOUR FAVORITE RHYTHMS", "Saved weeks", "Keep the weeks that made life easier.")}<div className="flex items-center gap-2 rounded-full border border-prep-line bg-prep-surface px-3 py-2 text-[8px] text-prep-muted"><Search className="h-3 w-3" /> Find a saved week</div>{[["The easy Sunday", "18 meals · 92g protein/day", mainRecipe.image], ["More plants, less fuss", "16 meals · 84g protein/day", breakfastRecipe.image], ["Budget-friendly week", "19 meals · $54 estimate", otherRecipes[1]?.image ?? mainRecipe.image]].map(([title, sub, image]) => <section key={title as string} className={`${card} flex items-center gap-2 overflow-hidden p-1.5`}><img src={image as string} alt="A meal from this saved week" width={150} height={110} loading="lazy" className="h-14 w-16 rounded-lg object-cover" /><div className="min-w-0 flex-1"><p className="text-[8px] font-bold text-prep-deep">{title as string}</p><p className="mt-1 text-[7px] text-prep-muted">{sub as string}</p></div><span className="mr-1 rounded-full bg-prep-soft px-2 py-1 text-[7px] font-bold text-prep-forest">Repeat</span></section>)}</div>;

  if (page === "guides") return <div className="space-y-3">{header("A FEW GOOD THINGS TO KNOW", "Guides for the everyday", "Small kitchen wisdom, made simple.")}<div className="flex gap-1.5">{["Smoothies", "Protein", "Prep tips"].map((x, i) => <span key={x} className={`rounded-full px-2.5 py-1 text-[7px] font-bold ${i === 0 ? "bg-prep-forest text-prep-surface" : "border border-prep-line bg-prep-surface text-prep-muted"}`}>{x}</span>)}</div><section className={`${card} overflow-hidden`}><img src={breakfastRecipe.image} alt="Fresh breakfast smoothie ingredients" width={500} height={220} fetchPriority="high" className="h-24 w-full object-cover" /><div className="p-2.5"><p className="text-[7px] font-extrabold uppercase tracking-wider text-prep-brass">A GOOD START</p><p className="mt-1 font-display text-lg font-bold text-prep-deep">Five minutes to a brighter breakfast</p><p className="mt-1 text-[7px] leading-relaxed text-prep-muted">Five simple blends to make your mornings feel a little easier.</p></div></section><div className="grid grid-cols-2 gap-2">{[["Plant protein", "A simple guide to the everyday staples"], ["Sunday prep", "Make the next few days feel lighter"]].map(([title, body]) => <div key={title} className={`${card} p-2`}><span className="grid h-6 w-6 place-items-center rounded-lg bg-prep-soft text-prep-forest"><Leaf className="h-3 w-3" /></span><p className="mt-2 text-[8px] font-bold text-prep-deep">{title}</p><p className="mt-1 text-[7px] leading-relaxed text-prep-muted">{body}</p></div>)}</div></div>;

  if (page === "onboarding") return <div className="space-y-3">{header("A GOOD PLACE TO BEGIN", "Welcome to your kitchen", "A few little details help make the week feel like yours.")}<div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < 2 ? "bg-prep-forest" : "bg-prep-line"}`} />)}</div><section className={`${card} p-3`}><p className="text-[8px] font-bold text-prep-deep">What would feel most helpful?</p>{[["⚡", "Save time on busy weekdays"], ["✦", "Build more protein into my meals"], ["♡", "Keep grocery costs in check"], ["✿", "Find a little more variety"]].map(([icon, text], i) => <div key={text} className={`mt-2 flex items-center gap-2 rounded-xl border p-2 ${i === 0 ? "border-prep-brass bg-prep-soft" : "border-prep-line"}`}><span className="text-sm">{icon}</span><span className="flex-1 text-[8px] font-semibold text-prep-deep">{text}</span>{i === 0 && <Check className="h-3 w-3 text-prep-forest" />}</div>)}</section><div className={`${card} flex items-center justify-between p-3`}><div><p className="text-[8px] font-bold text-prep-deep">Cooking for</p><p className="mt-1 text-[7px] text-prep-muted">Set your usual servings</p></div><span className="font-display text-xl font-bold text-prep-forest">2 <span className="font-sans text-[7px]">people</span></span></div>{button("Next: your preferences")}</div>;

  return <div className="space-y-3">{header("A QUIETER KIND OF SECURITY", "Change password", "Keep your account safe and personal.")}<section className={`${card} space-y-3 p-3`}>{["Current password", "New password", "Confirm new password"].map((label) => <label key={label} className="block"><span className="text-[7px] font-bold text-prep-deep">{label}</span><span className="mt-1 flex h-8 items-center gap-2 rounded-lg border border-prep-line bg-prep-canvas px-2 text-[8px] text-prep-muted"><LockKeyhole className="h-3 w-3" /> ••••••••••••</span></label>)}</section><div className="rounded-xl bg-prep-soft p-2.5"><p className="flex items-center gap-1.5 text-[8px] font-bold text-prep-deep"><LockKeyhole className="h-3 w-3 text-prep-forest" /> A strong password is your first line of care</p><p className="mt-1 text-[7px] leading-relaxed text-prep-muted">Use a phrase you can remember and nobody else can guess.</p></div>{button("Update password")}</div>;
}

function MealLine({ recipe, slot }: { recipe: (typeof RECIPES)[number]; slot: string }) {
  return <div className="flex items-center gap-2"><img src={recipe.image} alt={recipe.title} width={100} height={100} loading="lazy" className="h-10 w-10 rounded-lg object-cover" /><div className="min-w-0 flex-1"><p className="text-[6px] font-extrabold uppercase tracking-wider text-prep-brass">{slot}</p><p className="line-clamp-1 text-[8px] font-bold text-prep-deep">{displayName(recipe.title)}</p><p className="text-[7px] text-prep-muted">{recipe.nutrition.protein}g protein · {recipe.totalMinutes} min</p></div><span className="grid h-6 w-6 place-items-center rounded-full border border-prep-line text-prep-forest"><Check className="h-3 w-3" /></span></div>;
}

function SettingsScreen({ header, card, title, eyebrow, subtitle, rows, action }: {
  header: (eyebrow: string, title: string, subtitle?: string) => React.ReactNode;
  card: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  rows: [string, string][];
  action: string;
}) {
  return <div className="space-y-3">{header(eyebrow, title, subtitle)}<section className={`${card} space-y-3 p-3`}>{rows.map(([label, value]) => <label key={label} className="block"><span className="text-[7px] font-bold text-prep-deep">{label}</span><span className="mt-1 flex h-8 items-center justify-between rounded-lg border border-prep-line bg-prep-canvas px-2 text-[8px] text-prep-muted">{value}<ChevronDown className="h-3 w-3" /></span></label>)}</section><span className="inline-flex rounded-full bg-prep-forest px-3 py-1.5 text-[8px] font-bold text-prep-surface">{action} <ArrowRight className="ml-1 h-3 w-3" /></span></div>;
}