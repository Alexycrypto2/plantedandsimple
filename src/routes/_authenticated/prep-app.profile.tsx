import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Star, Settings, Lock, User, Trash2, LogOut, Eye, EyeOff, Crown, ChevronRight, Wallet, Bell, Snowflake, Leaf, Share2, HelpCircle, Archive, CalendarDays, Lightbulb, Heart, ShoppingBasket, Flame } from "lucide-react";
import { useCurrentPlan, useFavorites, usePantry, useProfile, useUser } from "@/prep-kit/lib/data";
import { BadgeGallery, BadgeShelf, TinyBadgeRow } from "@/prep-kit/components/BadgeShelf";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "@tanstack/react-router";
import { useUpdateProfile } from "@/prep-kit/lib/data";
import { toast } from "sonner";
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
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [panel, setPanel] = useState<null | "account" | "password" | "notifications">(null);
  const badgeInput = { plannedMeals: planned, prepComplete: prepN > 0 && (plan.data?.prep_done.length ?? 0) >= prepN, groceryComplete: groceryN > 0 && ticked >= groceryN, favourites: favs.data?.size ?? 0 };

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
          <div className="flex items-start gap-4 rounded-3xl border border-[#2A5F3A]/10 bg-white p-5 shadow-[0_10px_30px_rgba(42,95,58,.07)]">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#2A5F3A] font-display text-2xl font-extrabold text-white">{initials}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-xl font-bold text-[#173D26]">{name}</span>
              {email && <span className="block truncate text-sm text-[#41584A]">{email}</span>}
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#EAF2E4] px-2.5 py-0.5 text-xs font-bold text-[#2A5F3A]"><Star className="h-3 w-3 fill-current" /> Lifetime member</span>
              {since && <span className="mt-1 block text-xs text-[#41584A]">Member since {since}</span>}
              {p && <span className="mt-1 block text-xs text-[#41584A]">{goal ? `${goal.l} · ` : ""}{p.protein_target}g protein/day · cooking for {p.servings}</span>}
              <TinyBadgeRow input={badgeInput} onOpen={() => setBadgesOpen(true)} />
            </span>
            <button type="button" onClick={() => setBadgesOpen(true)} className="flex-none rounded-full bg-[#FAF6EE] px-3 py-2 text-xs font-extrabold text-[#173D26] ring-1 ring-[#C9A86A]/50">View all badges</button>
          </div>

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
          <button type="button" onClick={() => setPanel(panel === "account" ? null : "account")} className="block w-full hover:bg-[#FAF6EE]"><Row icon={User} title="Account Settings" sub="Name, email, photo" /></button>
          {panel === "account" && <AccountPanel name={name} email={email} />}
          <button type="button" onClick={() => setPanel(panel === "password" ? null : "password")} className="block w-full hover:bg-[#FAF6EE]"><Row icon={Lock} title="Change Password" sub="Keep your account secure" /></button>
          {panel === "password" && <PasswordPanel />}
          <div className="bg-[#EAF2E4]/70"><Row icon={Crown} title="Prep System — $27 once" sub="Lifetime access · no subscription" right={<span className="rounded-full bg-[#2A5F3A] px-2.5 py-1 text-[11px] font-extrabold text-white">Active</span>} /></div>
          <Link to="/prep-app/grocery" className="block bg-[#EAF2E4]/70 hover:bg-[#EAF2E4]"><Row icon={Wallet} title="Budget & Spending" sub={budget ? `$${estimate.toFixed(2)} estimate · $${budget.toFixed(0)} budget / week` : `$${estimate.toFixed(2)} estimate · set your weekly budget (suggested $${suggestedBudget(estimate)})`} /></Link>
          <div>
            <Row icon={Bell} title="Notifications" sub={notify ? "On" : "Off"} right={
              <button role="switch" aria-checked={notify} aria-label="Notifications" onClick={() => { const v = !notify; setNotify(v); try { localStorage.setItem(NOTIFY_KEY, v ? "1" : "0"); } catch { /* ignore */ } }} className={`relative h-7 w-12 flex-none rounded-full transition-colors ${notify ? "bg-[#2A5F3A]" : "bg-[#C9D6C9]"}`}>
                <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${notify ? "left-[22px]" : "left-0.5"}`} />
              </button>} />
          </div>
          <button type="button" onClick={() => setPanel(panel === "notifications" ? null : "notifications")} className="block w-full hover:bg-[#FAF6EE]"><Row icon={Bell} title="Notification Settings" sub="Reminders, summary, quiet hours" /></button>
          {panel === "notifications" && <NotificationsPanel />}
          <Link to="/prep-app/kitchen" className="block hover:bg-[#FAF6EE]"><Row icon={Snowflake} title="Freezer Inventory" sub={`${freezerN} meal${freezerN === 1 ? "" : "s"} stored`} /></Link>
          <a href="#preferences" className="block hover:bg-[#FAF6EE]"><Row icon={Leaf} title="Dietary Preferences" sub={dietary.length ? dietary.join(", ") : "No allergies or dislikes set"} /></a>
          <button onClick={shareApp} className="block w-full hover:bg-[#FAF6EE]"><Row icon={Share2} title="Share App" sub={shared ? "Link copied!" : undefined} /></button>
          <Link to="/contact" className="block hover:bg-[#FAF6EE]"><Row icon={HelpCircle} title="Help & Support" /></Link>
          <Link to="/prep-app/pantry" className="block hover:bg-[#FAF6EE]"><Row icon={Archive} title="Pantry" sub={`${pantry.data?.length ?? 0} pantry staple${(pantry.data?.length ?? 0)===1?"":"s"} you already have`} /></Link>
          <Link to="/prep-app/plans" className="block hover:bg-[#FAF6EE]"><Row icon={CalendarDays} title="Saved Weeks" /></Link>
          <Link to="/prep-app/favourites" className="block hover:bg-[#FAF6EE]"><Row icon={Heart} title="Favourites" sub={(favs.data?.size ?? 0) ? `${favs.data!.size} saved recipe${favs.data!.size === 1 ? "" : "s"}` : "Recipes you love, in one place"} /></Link>
          <Link to="/prep-app/guides" className="block hover:bg-[#FAF6EE]"><Row icon={Lightbulb} title="Guides & Smoothies" /></Link>
          <SignOutRow />
          <DeleteAccountRow />
        </nav>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <section id="preferences" className="scroll-mt-24">
          <p className="eyebrow mb-3">Your preferences</p>
          <ProfileForm submitLabel="Save changes" wide />
        </section>
        <BadgeShelf input={{ plannedMeals: planned, prepComplete: prepN > 0 && (plan.data?.prep_done.length ?? 0) >= prepN, groceryComplete: groceryN > 0 && ticked >= groceryN, favourites: favs.data?.size ?? 0 }} />
      </div>

      <BadgeGallery input={badgeInput} open={badgesOpen} onClose={() => setBadgesOpen(false)} />
      <p className="flex items-center justify-center gap-1.5 pb-2 text-xs font-semibold text-[#41584A]"><Leaf className="h-3.5 w-3.5 text-[#2A5F3A]" /> PlantedAndSimple</p>
    </div>
  );
}

function AccountPanel({ name, email }: { name: string; email: string }) {
  const [displayName, setDisplayName] = useState(name);
  const update = useUpdateProfile();
  return (
    <div className="space-y-3 bg-[#FAF6EE] px-4 py-4">
      <label className="block text-xs font-extrabold uppercase tracking-wider text-[#41584A]">Full name
        <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1.5 h-11 w-full rounded-full border border-[#2A5F3A]/15 bg-white px-4 text-sm font-semibold normal-case tracking-normal text-[#173D26] outline-none focus:border-[#2A5F3A]" />
      </label>
      <label className="block text-xs font-extrabold uppercase tracking-wider text-[#41584A]">Email address
        <input value={email} readOnly className="mt-1.5 h-11 w-full rounded-full border border-[#2A5F3A]/10 bg-white/70 px-4 text-sm font-semibold normal-case tracking-normal text-[#41584A]" />
      </label>
      <p className="text-xs text-[#41584A]">Email is your sign-in and purchase email. To change it, contact support so your access moves with you.</p>
      <button type="button" disabled={update.isPending || !displayName.trim()} onClick={() => update.mutate({ display_name: displayName.trim() }, { onSuccess: () => toast.success("Account saved"), onError: () => toast.error("Could not save. Try again.") })} className="w-full rounded-full bg-[#2A5F3A] py-3 text-sm font-extrabold text-white disabled:opacity-50">Save changes</button>
    </div>
  );
}

function PasswordPanel() {
  const [current, setCurrent] = useState(""); const [next, setNext] = useState(""); const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const checks = [
    { label: "At least 8 characters", ok: next.length >= 8 },
    { label: "One uppercase letter", ok: /[A-Z]/.test(next) },
    { label: "One number", ok: /\d/.test(next) },
    { label: "One symbol (e.g. ! @ #)", ok: /[^A-Za-z0-9]/.test(next) },
  ];
  const strength = checks.filter((c) => c.ok).length;
  async function submit() {
    if (next !== confirm) { toast.error("New passwords do not match"); return; }
    if (strength < 4) { toast.error("Use a stronger password"); return; }
    setBusy(true);
    try {
      const { data } = await supabase.auth.getUser();
      const email = data.user?.email;
      if (!email) throw new Error("Not signed in");
      const { error: signErr } = await supabase.auth.signInWithPassword({ email, password: current });
      if (signErr) throw new Error("Current password is not correct");
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) throw error;
      toast.success("Password updated");
      setCurrent(""); setNext(""); setConfirm("");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not update password"); }
    setBusy(false);
  }
  const field = (label: string, value: string, set: (v: string) => void) => (
    <label className="block text-xs font-extrabold uppercase tracking-wider text-[#41584A]">{label}
      <span className="relative mt-1.5 block">
        <input type={show ? "text" : "password"} value={value} onChange={(e) => set(e.target.value)} autoComplete="new-password" className="h-11 w-full rounded-full border border-[#2A5F3A]/15 bg-white px-4 pr-11 text-sm font-semibold normal-case tracking-normal text-[#173D26] outline-none focus:border-[#2A5F3A]" />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide passwords" : "Show passwords"} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#41584A]">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
      </span>
    </label>
  );
  return (
    <div className="space-y-3 bg-[#FAF6EE] px-4 py-4">
      <p className="rounded-2xl bg-[#EAF2E4] px-4 py-3 text-sm font-semibold text-[#173D26]">Create a strong password to keep your account secure.</p>
      {field("Current password", current, setCurrent)}
      {field("New password", next, setNext)}
      {field("Confirm new password", confirm, setConfirm)}
      <div>
        <div className="flex justify-between text-xs font-bold text-[#41584A]"><span>Password strength</span><span>{["Weak", "Weak", "Okay", "Good", "Strong"][strength]}</span></div>
        <div className="mt-1.5 flex gap-1">{[0,1,2,3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < strength ? "bg-gradient-to-r from-[#2A5F3A] to-[#C9A86A]" : "bg-[#E7DFCE]"}`} />)}</div>
      </div>
      <ul className="space-y-1 text-sm text-[#41584A]">
        {checks.map((c) => <li key={c.label} className={c.ok ? "font-bold text-[#2A5F3A]" : ""}>{c.ok ? "✓" : "○"} {c.label}</li>)}
      </ul>
      <button type="button" disabled={busy} onClick={submit} className="w-full rounded-full bg-[#2A5F3A] py-3 text-sm font-extrabold text-white disabled:opacity-50">Update password</button>
      <Link to="/auth" className="block text-center text-sm font-bold text-[#2A5F3A] underline underline-offset-4">Forgot current password?</Link>
    </div>
  );
}

function NotificationsPanel() {
  const items = [
    { key: "prep-notify-meals", title: "Meal reminders", sub: "Gentle nudge to prep and cook", def: true },
    { key: "prep-notify-summary", title: "Weekly planner summary", sub: "Your week ahead, every Sunday", def: true },
    { key: "prep-notify-badges", title: "Badge & streak updates", sub: "Celebrate progress as you grow", def: true },
    { key: "prep-notify-recipes", title: "New recipes & tips", sub: "Fresh vegan ideas weekly", def: false },
    { key: "prep-notify-quiet", title: "Quiet hours", sub: "Pause all notifications 9:00 PM – 7:00 AM", def: true },
  ];
  const [state, setState] = useState<Record<string, boolean>>(() => Object.fromEntries(items.map((i) => { try { const v = localStorage.getItem(i.key); return [i.key, v === null ? i.def : v === "1"]; } catch { return [i.key, i.def]; } })));
  return (
    <div className="space-y-2 bg-[#FAF6EE] px-4 py-4">
      {items.map((i) => (
        <div key={i.key} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3">
          <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold text-[#173D26]">{i.title}</span><span className="block text-xs text-[#41584A]">{i.sub}</span></span>
          <button type="button" role="switch" aria-checked={state[i.key]} aria-label={i.title} onClick={() => { const v = !state[i.key]; setState({ ...state, [i.key]: v }); try { localStorage.setItem(i.key, v ? "1" : "0"); } catch { /* ignore */ } }} className={`relative h-7 w-12 flex-none rounded-full transition-colors ${state[i.key] ? "bg-[#2A5F3A]" : "bg-[#C9D6C9]"}`}>
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${state[i.key] ? "left-[22px]" : "left-0.5"}`} />
          </button>
        </div>
      ))}
      <p className="text-xs text-[#41584A]">Saved on this device. Times are in your local time zone.</p>
    </div>
  );
}

function SignOutRow() {
  const navigate = useNavigate();
  return <button type="button" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/prep", replace: true }); }} className="block w-full hover:bg-[#FAF6EE]"><Row icon={LogOut} title="Sign Out" /></button>;
}

function DeleteAccountRow() {
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    try {
      const { data } = await supabase.auth.getUser();
      const id = data.user?.id;
      if (!id) throw new Error("Not signed in");
      await supabase.from("prep_favorites").delete().eq("user_id", id);
      await supabase.from("prep_pantry_items").delete().eq("user_id", id);
      await supabase.from("prep_meal_plans").delete().eq("user_id", id);
      await supabase.from("prep_profiles").delete().eq("id", id);
      await supabase.auth.signOut();
      toast.success("Your prep data was deleted");
      navigate({ to: "/prep", replace: true });
    } catch { toast.error("Could not delete. Contact support and we will remove it."); setBusy(false); }
  }
  if (!confirming) return <button type="button" onClick={() => setConfirming(true)} className="block w-full hover:bg-red-50"><Row icon={Trash2} title="Delete Account" sub="Remove your prep data" /></button>;
  return (
    <div className="space-y-3 bg-red-50 px-4 py-4">
      <p className="text-sm font-bold text-red-900">Delete your account data?</p>
      <p className="text-sm text-red-900/80">This removes your plans, favourites, pantry and profile. It cannot be undone. Your login email record is removed by support on request.</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setConfirming(false)} className="rounded-full bg-white py-3 text-sm font-extrabold text-[#173D26]">Keep account</button>
        <button type="button" disabled={busy} onClick={remove} className="rounded-full bg-red-700 py-3 text-sm font-extrabold text-white disabled:opacity-50">Delete</button>
      </div>
    </div>
  );
}
