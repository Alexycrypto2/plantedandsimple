import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Archive, Bell, CalendarDays, Crown, Heart, HelpCircle, Leaf, Lightbulb, Lock, LogOut, Share2, SlidersHorizontal, Snowflake, Star, TrendingUp, User } from "lucide-react";
import { useCurrentPlan, useFavorites, usePantry, usePlans, useProfile, useUser } from "@/prep-kit/lib/data";
import { BadgeGallery, BadgeIcon, useBadges } from "@/prep-kit/components/BadgeShelf";
import { Avatar, CARD, EYEBROW, Row } from "@/prep-kit/components/ProfileKit";
import { supabase } from "@/integrations/supabase/client";
import { planRecipeCounts, buildGrocery } from "@/prep-kit/lib/grocery";
import { buildPrepPlan } from "@/prep-kit/lib/prep";
import { estimateGrocery, readBudget } from "@/prep-kit/lib/budget";
import { DAYS, DAY_LABEL, SLOTS } from "@/prep-kit/data/types";
import { RECIPE_BY_ID } from "@/prep-kit/data/content";
import { GOALS } from "./prep-app.onboarding";

export const Route = createFileRoute("/_authenticated/prep-app/profile")({
  head: () => ({ meta: [{ title: "Profile — Planted & Simple" }, { name: "description", content: "Your account, preferences and library." }, { property: "og:title", content: "Profile — Planted & Simple" }, { property: "og:description", content: "Your account, preferences and library." }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const profile = useProfile();
  const user = useUser();
  const pantry = usePantry();
  const plans = usePlans();
  const plan = useCurrentPlan();
  const favs = useFavorites();
  const navigate = useNavigate();
  const p = profile.data;
  const meta = (user.data?.user_metadata ?? {}) as Record<string, unknown>;
  const name = p?.display_name || (typeof meta.full_name === "string" ? meta.full_name : "") || user.data?.email?.split("@")[0] || "Member";
  const slots = plan.data?.slots ?? {};
  const planned = [...planRecipeCounts(slots).values()].reduce((a, b) => a + b, 0);
  const groceryItems = plan.data ? buildGrocery(slots) : [];
  const groceryN = groceryItems.length;
  const ticked = plan.data?.grocery_checked.length ?? 0;
  const prep = plan.data ? buildPrepPlan(slots, p?.servings ?? 1) : null;
  const prepN = prep?.tasks.length ?? 0;
  const freezerN = prep?.storage.filter((s) => s.where === "freezer").length ?? 0;
  const goal = GOALS.find((g) => g.v === p?.goal);
  const estimate = estimateGrocery(groceryItems, (pantry.data ?? []).map((x) => x.name));
  const budget = readBudget();
  const savedWeeks = (plans.data ?? []).length;
  const pantryN = pantry.data?.length ?? 0;
  const favN = favs.data?.size ?? 0;

  const proteinPerDay = DAYS.map((d) => SLOTS.reduce((sum, slot) => { const id = slots[d]?.[slot]; return sum + (id ? RECIPE_BY_ID[id]?.nutrition.protein ?? 0 : 0); }, 0));
  const proteinTarget = p?.protein_target ?? 100;
  const avgProtein = Math.round(proteinPerDay.reduce((a, b) => a + b, 0) / DAYS.length);
  const daysHitTarget = proteinPerDay.filter((n) => n >= proteinTarget).length;
  const lowestDay = proteinPerDay.indexOf(Math.min(...proteinPerDay));
  const highestDay = proteinPerDay.indexOf(Math.max(...proteinPerDay));
  const goalPct = Math.min(100, Math.round((avgProtein / proteinTarget) * 100));
  const ring = 2 * Math.PI * 30;

  const [shared, setShared] = useState(false);
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const badgeInput = { plannedMeals: planned, prepComplete: prepN > 0 && (plan.data?.prep_done.length ?? 0) >= prepN, groceryComplete: groceryN > 0 && ticked >= groceryN, favourites: favN };
  const { badges } = useBadges(badgeInput);
  const earned = badges.filter((b) => b.earned);

  async function shareApp() {
    const url = `${window.location.origin}/prep`;
    try { if (navigator.share) { await navigator.share({ title: "PlantedAndSimple Meal Prep", text: "Easy high-protein vegan meal prep, planned for the week.", url }); return; } throw new Error("no share"); }
    catch { try { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 2000); } catch { /* clipboard unavailable */ } }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Identity — mockup screen 01 */}
      <section className="flex flex-col items-center pt-2 text-center">
        <Avatar name={name} size={112} editable />
        <h1 className="mt-3 font-display text-[2rem] font-bold leading-tight text-[#173D26]">{name}</h1>
        <p className="mt-0.5 text-sm text-[#41584A]">Home cook · {goal ? goal.l : "Cooking simply, eating well"}</p>
        <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#FAF3E2] px-3 py-1 text-xs font-extrabold text-[#A98A4F] ring-1 ring-[#C9A86A]/50">
          <Star className="h-3.5 w-3.5 fill-current" /> Lifetime member
        </span>

        {/* Tiny earned badges only, labelled like the mockup */}
        {earned.length ? (
          <button type="button" onClick={() => setBadgesOpen(true)} aria-label={`${earned.length} badges earned. View all badges`}
            className="mt-5 flex flex-wrap items-start justify-center gap-x-4 gap-y-3">
            {earned.slice(0, 5).map((b) => (
              <span key={b.id} className="flex w-16 flex-col items-center gap-1.5">
                <BadgeIcon badge={b} size="tiny" />
                <span className="text-[11px] font-bold leading-tight text-[#41584A]">{b.title}</span>
              </span>
            ))}
            {earned.length > 5 && (
              <span className="flex w-16 flex-col items-center gap-1.5">
                <span className="grid h-7 min-w-7 place-items-center rounded-full bg-[#EAF2E4] px-1 text-[11px] font-extrabold text-[#2A5F3A] ring-1 ring-[#C9A86A]/60">+{earned.length - 5}</span>
                <span className="text-[11px] font-bold leading-tight text-[#41584A]">more</span>
              </span>
            )}
          </button>
        ) : (
          <button type="button" onClick={() => setBadgesOpen(true)} className="mt-5 text-sm font-bold text-[#2A5F3A] underline decoration-[#C9A86A] decoration-2 underline-offset-4">
            Earn your first badge →
          </button>
        )}
        <button type="button" onClick={() => setBadgesOpen(true)} className="mt-3 text-xs font-extrabold text-[#41584A] hover:text-[#2A5F3A]">
          View all badges <span aria-hidden>›</span>
        </button>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          {/* Settings rows — each opens its own page */}
          <nav className={`${CARD} divide-y divide-[#2A5F3A]/8`} aria-label="Profile settings">
            <Link to="/prep-app/account" className="block hover:bg-[#FAF6EE]"><Row icon={User} title="Account Settings" sub="Name, email, photo" /></Link>
            <Link to="/prep-app/preferences" className="block hover:bg-[#FAF6EE]"><Row icon={SlidersHorizontal} title="Preferences" sub="Dietary, budget, prep day" /></Link>
            <Link to="/prep-app/notifications" className="block hover:bg-[#FAF6EE]"><Row icon={Bell} title="Notifications" sub="Reminders & quiet hours" /></Link>
            <Link to="/prep-app/budget" className="block hover:bg-[#FAF6EE]"><Row icon={TrendingUp} title="Budget and Spending" sub={budget ? `$${estimate.toFixed(0)} estimated · $${budget.toFixed(0)} budget / week` : "Weekly overview & chart"} /></Link>
          </nav>

          {/* My Library */}
          <div>
            <p className={`${EYEBROW} mb-2 px-1`}>My Library</p>
            <nav className={`${CARD} divide-y divide-[#2A5F3A]/8`} aria-label="My library">
              <Link to="/prep-app/favourites" className="block hover:bg-[#FAF6EE]"><Row icon={Heart} title="Favourites" sub={favN ? `${favN} saved recipe${favN === 1 ? "" : "s"}` : "Saved recipes"} /></Link>
              <Link to="/prep-app/plans" className="block hover:bg-[#FAF6EE]"><Row icon={CalendarDays} title="Saved Weeks" sub={savedWeeks ? `${savedWeeks} week${savedWeeks === 1 ? "" : "s"} kept` : "Meal plans you kept"} /></Link>
              <Link to="/prep-app/pantry" className="block hover:bg-[#FAF6EE]"><Row icon={Archive} title="Pantry" sub={pantryN ? `${pantryN} item${pantryN === 1 ? "" : "s"} you already have` : "Staples you already have"} /></Link>
              <Link to="/prep-app/freezer" className="block hover:bg-[#FAF6EE]"><Row icon={Snowflake} title="Freezer" sub={freezerN ? `${freezerN} item${freezerN === 1 ? "" : "s"} stored` : "Nothing stored yet"} /></Link>
            </nav>
          </div>
        </div>

        <div className="space-y-5">
          {/* My Week — real planned protein, kept from the previous profile */}
          <section className={`${CARD} p-5`}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-[#173D26]">My Week · Protein planned</p>
              <span className="rounded-full bg-[#EAF2E4] px-2.5 py-1 text-[11px] font-bold text-[#2A5F3A]">{proteinTarget}g target</span>
            </div>
            {planned ? (
              <>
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
              </>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[#41584A]">Nothing planned yet this week. <Link to="/prep-app/planner" className="font-bold text-[#2A5F3A] underline underline-offset-4">Plan your week</Link> and your protein will show here.</p>
            )}
          </section>

          {/* Preserved extras */}
          <div>
            <p className={`${EYEBROW} mb-2 px-1`}>More</p>
            <nav className={`${CARD} divide-y divide-[#2A5F3A]/8`} aria-label="More options">
              <Link to="/prep-app/password" className="block hover:bg-[#FAF6EE]"><Row icon={Lock} title="Change Password" sub="Keep your account secure" /></Link>
              <div className="bg-[#EAF2E4]/70"><Row icon={Crown} title="Prep System — $27 once" sub="Lifetime access · no subscription" right={<span className="rounded-full bg-[#2A5F3A] px-2.5 py-1 text-[11px] font-extrabold text-white">Active</span>} /></div>
              <Link to="/prep-app/guides" className="block hover:bg-[#FAF6EE]"><Row icon={Lightbulb} title="Guides & Smoothies" /></Link>
              <button type="button" onClick={shareApp} className="block w-full hover:bg-[#FAF6EE]"><Row icon={Share2} title="Share App" sub={shared ? "Link copied!" : undefined} /></button>
              <button type="button" onClick={() => setHelpOpen(!helpOpen)} aria-expanded={helpOpen} className="block w-full hover:bg-[#FAF6EE]"><Row icon={HelpCircle} title="Help & Support" sub="Stay in the app" /></button>
              {helpOpen && <div className="bg-[#FAF6EE] px-5 py-4 text-sm text-[#173D26]"><p className="font-bold">Need a hand?</p><p className="mt-1 text-[#41584A]">Check Guides & Smoothies above, or email <a className="font-bold text-[#2A5F3A] underline" href="mailto:support@plantedandsimple.com">support@plantedandsimple.com</a> and we will help with your account or access.</p></div>}
              <button type="button" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/prep", replace: true }); }} className="block w-full hover:bg-[#FAF6EE]"><Row icon={LogOut} title="Sign Out" /></button>
            </nav>
          </div>
        </div>
      </div>

      <BadgeGallery input={badgeInput} open={badgesOpen} onClose={() => setBadgesOpen(false)} />
      <p className="flex items-center justify-center gap-1.5 pb-2 text-xs font-semibold text-[#41584A]"><Leaf className="h-3.5 w-3.5 text-[#2A5F3A]" /> PlantedAndSimple</p>
    </div>
  );
}
