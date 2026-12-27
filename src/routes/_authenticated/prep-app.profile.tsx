import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Star, Settings, ChevronRight, Wallet, Bell, Snowflake, Leaf, Share2, HelpCircle, Archive, CalendarDays, Lightbulb, Heart, ShoppingBasket, Flame } from "lucide-react";
import { useCurrentPlan, useFavorites, usePantry, useProfile, useUser } from "@/prep-kit/lib/data";
import { BadgeShelf } from "@/prep-kit/components/BadgeShelf";
import { planRecipeCounts, buildGrocery } from "@/prep-kit/lib/grocery";
import { buildPrepPlan } from "@/prep-kit/lib/prep";
import { estimateGrocery, readBudget, suggestedBudget } from "@/prep-kit/lib/budget";
import { DAYS, DAY_LABEL, SLOTS } from "@/prep-kit/data/types";
import { RECIPE_BY_ID } from "@/prep-kit/data/content";
import { ProfileForm, GOALS } from "./prep-app.onboarding";

export const Route = createFileRoute("/_authenticated/prep-app/profile")({
  head: () => ({ meta: [{ title: "Profile — Planted & Simple" }, { name: "description", content: "Your preferences." }, { property: "og:title", content: "Profile — Planted & Simple" }, { property: "og:description", content: "Your preferences." }] }),
  component: ProfilePage,
});

const NOTIFY_KEY = "prep-notifications";

function Row({ icon: Icon, title, sub, right }: { icon: typeof Wallet; title: string; sub?: string; right?: ReactNode }) {
  return (
    <span className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#EAF2E4] text-[#2A5F3A]"><Icon className="h-4.5 w-4.5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-[#173D26]">{title}</span>
        {sub && <span className="block truncate text-xs text-[#41584A]">{sub}</span>}
      </span>
      {right ?? <ChevronRight className="h-4 w-4 flex-none text-[#41584A]" />}
    </span>
  );
}

function ProfilePage() {
  const profile = useProfile();
  const user = useUser();
  const pantry = usePantry();
  const p = profile.data;
  const name = p?.display_name || user.data?.email?.split("@")[0] || "Member";
  const email = user.data?.email ?? "";
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const since = p?.created_at ? new Date(p.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : null;
  const plan = useCurrentPlan();
  const favs = useFavorites();
  const slots = plan.data?.slots ?? {};
  const planned = [...planRecipeCounts(slots).values()].reduce((a, b) => a + b, 0);
  const groceryItems = plan.data ? buildGrocery(slots) : [];
  const groceryN = groceryItems.length;
  const ticked = plan.data?.grocery_checked.length ?? 0;
  const prep = plan.data ? buildPrepPlan(slots, 1) : null;
  const prepN = prep?.tasks.length ?? 0;
  const freezerN = prep?.storage.filter((s) => s.where === "freezer").length ?? 0;
  const goal = GOALS.find((g) => g.v === p?.goal);
  const rawEstimate: unknown = estimateGrocery(groceryItems, (pantry.data ?? []).map((x) => x.name));
  const estimate = typeof rawEstimate === "number" ? rawEstimate : Number((rawEstimate as { total?: number; estimate?: number } | null)?.total ?? (rawEstimate as { estimate?: number } | null)?.estimate ?? 0);
const budget = readBudget();
  const dietary = [...(p?.allergies ?? []), ...(p?.dislikes ?? [])].filter(Boolean);
  const proteinPerDay = DAYS.map((d) => SLOTS.reduce((sum, slot) => { const id = slots[d]?.[slot]; return sum + (id ? RECIPE_BY_ID[id]?.nutrition.protein ?? 0 : 0); }, 0));
  const proteinTarget = p?.protein_target ?? 100;
  const avgProtein = Math.round(proteinPerDay.reduce((a, b) => a + b, 0) / DAYS.length);
  const daysHitTarget = proteinPerDay.filter((n) => n >= proteinTarget).length;
  const lowestDay = proteinPerDay.indexOf(Math.min(...proteinPerDay));
  const highestDay = proteinPerDay.indexOf(Math.max(...proteinPerDay));
  const mainMeals = DAYS.reduce((n, d) => n + (["breakfast", "lunch", "dinner"] as const).filter((s) => slots[d]?.[s]).length, 0);
  const goalPct = Math.min(100, Math.round((avgProtein / proteinTarget) * 100));
  const ring = 2 * Math.PI * 30;
  const [notify, setNotify] = useState<boolean>(() => { try { return localStorage.getItem(NOTIFY_KEY) !== "0"; } catch { return true; } });
  const [shared, setShared] = useState(false);

  async function shareApp() {
    const url = `${window.location.origin}/prep`;
    try { if (navigator.share) { await navigator.share({ title: "PlantedAndSimple Meal Prep", text: "Easy high-protein vegan meal prep, planned for the week.", url }); return; } throw new Error("no share"); }
    catch { try { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 2000); } catch { /* clipboard unavailable */ } }
  }

  const stats = [
    { icon: Flame, value: planned, label: "Meals planned", color: "text-[#E07B2A]" },
    { icon: Heart, value: favs.data?.size ?? 0, label: "Favourites", color: "text-[#D95D6A]" },
    { icon: ShoppingBasket, value: ticked, label: "Grocery ticked", color: "text-[#2A5F3A]" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold text-[#173D26] sm:text-4xl">Profile <Leaf className="h-5 w-5 text-[#2A5F3A]" /></h1>
        <a href="#preferences" aria-label="Profile settings" className="flex h-10 w-10 items-center justify-center rounded-full border border-[#2A5F3A]/15 bg-white text-[#173D26]"><Settings className="h-5 w-5" /></a>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          {/* User card */}
          <a href="#preferences" className="flex items-center gap-4 rounded-3xl border border-[#2A5F3A]/10 bg-white p-5 shadow-[0_10px_30px_rgba(42,95,58,.07)]">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#2A5F3A] font-display text-2xl font-extrabold text-white">{initials}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-xl font-bold text-[#173D26]">{name}</span>
              {email && <span className="block truncate text-sm text-[#41584A]">{email}</span>}
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#EAF2E4] px-2.5 py-0.5 text-xs font-bold text-[#2A5F3A]"><Star className="h-3 w-3 fill-current" /> Lifetime member</span>
              {since && <span className="mt-1 block text-xs text-[#41584A]">Member since {since}</span>}
              {p && <span className="mt-1 block text-xs text-[#41584A]">{goal ? `${goal.e} ${goal.l} · ` : ""}{p.protein_target}g protein/day · cooking for {p.servings}</span>}
            </span>
            <ChevronRight className="h-5 w-5 flex-none text-[#41584A]" />
          </a>

          {/* Stat cards */}
          <div className={`grid gap-3 ${stats.some((s) => s.value > 0) ? "grid-cols-3" : "hidden"}`}>
            {stats.filter((s) => s.value > 0).map((s) => (
              <div key={s.label} className="rounded-3xl border border-[#2A5F3A]/10 bg-white p-3.5 shadow-[0_10px_30px_rgba(42,95,58,.06)] lg:flex lg:items-center lg:gap-3">
                <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-[#EAF2E4]"><s.icon className={`h-5 w-5 ${s.color}`} /></span>
                <span className="mt-2 block lg:mt-0">
                  <span className="block font-display text-2xl font-extrabold leading-none text-[#173D26]">{s.value}</span>
                  <span className="mt-1 block text-xs text-[#41584A]">{s.label}</span>
                </span>
              </div>
            ))}
          </div>

          {/* My Week */}
          <section className="rounded-3xl border border-[#2A5F3A]/10 bg-white p-5 shadow-[0_10px_30px_rgba(42,95,58,.06)]">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-[#173D26]">My Week · Protein planned</p>
              <span className="rounded-full bg-[#EAF2E4] px-2.5 py-1 text-[11px] font-bold text-[#2A5F3A]">{proteinTarget}g target</span>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-display text-3xl font-extrabold leading-none text-[#173D26]">{avgProtein}g<span className="text-sm font-bold text-[#41584A]"> / day average</span></p>
                <p className="mt-2 text-xs leading-relaxed text-[#41584A]">{daysHitTarget} of 7 days hit your target · Lowest {DAY_LABEL[DAYS[lowestDay]]} {proteinPerDay[lowestDay]}g · Highest {DAY_LABEL[DAYS[highestDay]]} {proteinPerDay[highestDay]}g</p>
              </div>
              <div className="relative h-20 w-20 flex-none" aria-label={`${goalPct}% of your daily protein target on average`}>
                <svg viewBox="0 0 72 72" className="h-20 w-20 -rotate-90">
                  <circle cx="36" cy="36" r="30" fill="none" stroke="#EAF2E4" strokeWidth="7" />
                  <circle cx="36" cy="36" r="30" fill="none" stroke="#2A5F3A" strokeWidth="7" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring - (ring * goalPct) / 100} />
                </svg>
                <span className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-base font-extrabold text-[#173D26]">{goalPct}%</span>
                  <span className="text-[9px] font-semibold text-[#41584A]">of goal</span>
                </span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1.5" role="img" aria-label={`Protein planned per day: ${DAYS.map((d, i) => `${d} ${proteinPerDay[i]} grams`).join(", ")}. Target ${proteinTarget} grams.`}>
              {proteinPerDay.map((n, i) => (
                <div key={DAYS[i]} title={`${DAYS[i]}: ${n}g protein planned`} className={`rounded-2xl px-1 py-2 text-center ${n >= proteinTarget ? "bg-[#2A5F3A] text-white" : "bg-[#EAF2E4] text-[#173D26]"}`}>
                  <span className="block text-[10px] font-bold uppercase opacity-80">{DAYS[i][0]}</span>
                  <span className="mt-0.5 block text-[11px] font-extrabold leading-none">{n ? `${n}g` : "—"}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-[#41584A]">{mainMeals} of 21 main meals planned{planned > mainMeals ? `, plus ${planned - mainMeals} snack${planned - mainMeals === 1 ? "" : "s"}` : ""}.</p>
          </section>
        </div>

        {/* Settings rows */}
        <nav className="divide-y divide-[#2A5F3A]/8 overflow-hidden rounded-3xl border border-[#2A5F3A]/10 bg-white shadow-[0_10px_30px_rgba(42,95,58,.06)]" aria-label="Profile options">
          <Link to="/prep-app/grocery" className="block bg-[#EAF2E4]/70 hover:bg-[#EAF2E4]"><Row icon={Wallet} title="Budget & Spending" sub={budget ? `$${estimate.toFixed(2)} estimate · $${budget.toFixed(0)} budget / week` : `$${estimate.toFixed(2)} estimate · set your weekly budget (suggested $${suggestedBudget(estimate)})`} /></Link>
          <div>
            <Row icon={Bell} title="Notifications" sub={notify ? "On" : "Off"} right={
              <button role="switch" aria-checked={notify} aria-label="Notifications" onClick={() => { const v = !notify; setNotify(v); try { localStorage.setItem(NOTIFY_KEY, v ? "1" : "0"); } catch { /* ignore */ } }} className={`relative h-7 w-12 flex-none rounded-full transition-colors ${notify ? "bg-[#2A5F3A]" : "bg-[#C9D6C9]"}`}>
                <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${notify ? "left-[22px]" : "left-0.5"}`} />
              </button>} />
          </div>
          <Link to="/prep-app/kitchen" className="block hover:bg-[#FAF6EE]"><Row icon={Snowflake} title="Freezer Inventory" sub={`${freezerN} meal${freezerN === 1 ? "" : "s"} stored`} /></Link>
          <a href="#preferences" className="block hover:bg-[#FAF6EE]"><Row icon={Leaf} title="Dietary Preferences" sub={dietary.length ? dietary.join(", ") : "No allergies or dislikes set"} /></a>
          <button onClick={shareApp} className="block w-full hover:bg-[#FAF6EE]"><Row icon={Share2} title="Share App" sub={shared ? "Link copied!" : undefined} /></button>
          <Link to="/contact" className="block hover:bg-[#FAF6EE]"><Row icon={HelpCircle} title="Help & Support" /></Link>
          <Link to="/prep-app/pantry" className="block hover:bg-[#FAF6EE]"><Row icon={Archive} title="Pantry" sub={`${pantry.data?.length ?? 0} pantry staple${(pantry.data?.length ?? 0)===1?"":"s"} you already have`} /></Link>
          <Link to="/prep-app/plans" className="block hover:bg-[#FAF6EE]"><Row icon={CalendarDays} title="Saved Weeks" /></Link>
          <Link to="/prep-app/favourites" className="block hover:bg-[#FAF6EE]"><Row icon={Heart} title="Favourites" sub={(favs.data?.size ?? 0) ? `${favs.data!.size} saved recipe${favs.data!.size === 1 ? "" : "s"}` : "Recipes you love, in one place"} /></Link>
          <Link to="/prep-app/guides" className="block hover:bg-[#FAF6EE]"><Row icon={Lightbulb} title="Guides & Smoothies" /></Link>
        </nav>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <section id="preferences" className="scroll-mt-24">
          <p className="eyebrow mb-3">Your preferences</p>
          <ProfileForm submitLabel="Save changes" wide />
        </section>
        <BadgeShelf input={{ plannedMeals: planned, prepComplete: prepN > 0 && (plan.data?.prep_done.length ?? 0) >= prepN, groceryComplete: groceryN > 0 && ticked >= groceryN, favourites: favs.data?.size ?? 0 }} />
      </div>

      <p className="flex items-center justify-center gap-1.5 pb-2 text-xs font-semibold text-[#41584A]"><Leaf className="h-3.5 w-3.5 text-[#2A5F3A]" /> PlantedAndSimple</p>
    </div>
  );
}
