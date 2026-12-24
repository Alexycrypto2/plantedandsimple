import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Home, BookOpen, CalendarDays, ShoppingBasket, ChefHat, Archive, Lightbulb, User, LogOut, Leaf, Bell, Sprout, Heart } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentPlan, useProfile, useUser } from "@/prep-kit/lib/data";
import { DAYS, SLOTS } from "@/prep-kit/data/types";

const MAIN_NAV = [
  { to: "/prep-app", label: "Home", icon: Home },
  { to: "/prep-app/planner", label: "Planner", icon: CalendarDays },
  { to: "/prep-app/recipes", label: "Recipes", icon: BookOpen },
  { to: "/prep-app/grocery", label: "Grocery", icon: ShoppingBasket },
  { to: "/prep-app/kitchen", label: "Prep", icon: ChefHat },
  { to: "/prep-app/profile", label: "Profile", icon: User },
] as const;

const SECONDARY_NAV = [
  { to: "/prep-app/favourites", label: "Favourites", icon: Heart },
  { to: "/prep-app/pantry", label: "Pantry", icon: Archive },
  { to: "/prep-app/plans", label: "Saved weeks", icon: CalendarDays },
  { to: "/prep-app/guides", label: "Guides", icon: Lightbulb },
] as const;

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`flex items-center gap-2 font-display text-lg font-bold tracking-tight ${light ? "text-white" : "text-[#2A5F3A]"}`}>
      <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full ${light ? "bg-white/15 text-white" : "bg-[#2A5F3A] text-white"}`}>
        <Leaf className="h-4 w-4" />
      </span>
      PlantedAndSimple
    </span>
  );
}

function initials(name: string) {
  return name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "P";
}

export function AppShell({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (l) => l.pathname });
  const profile = useProfile();
  const user = useUser();
  const plan = useCurrentPlan();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  const isActive = (to: string) => (to === "/prep-app" ? pathname === to : pathname === to || pathname.startsWith(`${to}/`));
  const onKitchen = isActive("/prep-app/kitchen");
  // Mobile bottom nav: Home, Planner, Recipes, Grocery, Profile —
  // on Prep Day the last slot becomes Prep (active) instead of Profile.
  const mobileNav = onKitchen
    ? [...MAIN_NAV.slice(0, 4), MAIN_NAV[4]]
    : [...MAIN_NAV.slice(0, 4), MAIN_NAV[5]];

  const displayName = profile.data?.display_name || user.data?.email?.split("@")[0] || "Member";
  const planned = plan.data
    ? DAYS.reduce((n, d) => n + SLOTS.filter((s) => plan.data!.slots[d]?.[s]).length, 0)
    : 0;
  const goalPct = Math.min(100, Math.round((planned / 28) * 100));

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/prep", replace: true });
  }

  return (
    <div className="prep-shell min-h-screen bg-[#FAF6EE] text-[#1E2B22] md:pl-60">
      <style>{`
        .prep-shell{font-family:ui-sans-system,system-ui,-apple-system,"Segoe UI",sans-serif}
        .prep-shell h1,.prep-shell h2,.prep-shell .font-display{font-family:Georgia,"Times New Roman",serif;letter-spacing:-.01em}
        .prep-shell main .bg-card{background:#fff;border-color:rgba(42,95,58,.09);box-shadow:0 10px 30px rgba(42,95,58,.07)}
        .prep-shell main .rounded-2xl{border-radius:1.25rem}
        .prep-shell main img{border-radius:1rem}
        .prep-shell main input,.prep-shell main select,.prep-shell main textarea{background:#fff;color:#1E2B22;border-radius:999px;border-color:rgba(42,95,58,.14);box-shadow:0 4px 16px rgba(42,95,58,.05)}
        .prep-shell main button{transition:transform .15s ease,opacity .15s ease}
        .prep-shell main button:active{transform:scale(.98)}
        .prep-shell .eyebrow{color:#2A5F3A;letter-spacing:.14em}
        @media print{.prep-shell{background:#fff}}
      `}</style>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto bg-[#2A5F3A] p-5 text-white md:flex">
        <Link to="/prep-app" className="mb-8"><Logo light /></Link>
        <nav className="flex flex-col gap-1" aria-label="Main">
          {MAIN_NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              preload="viewport"
              aria-current={isActive(n.to) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm transition-colors ${isActive(n.to) ? "bg-white font-bold text-[#173D26] shadow" : "font-medium text-white/85 hover:bg-white/10"}`}
            >
              <n.icon className="h-4 w-4 flex-none" /> {n.label}
            </Link>
          ))}
        </nav>

        <nav className="mt-6 flex flex-col gap-0.5 border-t border-white/15 pt-4" aria-label="More">
          {SECONDARY_NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              preload="viewport"
              aria-current={isActive(n.to) ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-full px-4 py-1.5 text-[13px] transition-colors ${isActive(n.to) ? "bg-white font-bold text-[#173D26]" : "text-white/70 hover:bg-white/10 hover:text-white"}`}
            >
              <n.icon className="h-3.5 w-3.5 flex-none" /> {n.label}
            </Link>
          ))}
          <Link to="/" className="rounded-full px-4 py-1.5 text-[13px] text-white/70 transition-colors hover:bg-white/10 hover:text-white">← Back to the shop</Link>
        </nav>

        <div className="mt-auto pt-6">
          <div className="rounded-[1.25rem] bg-[#EAF2E4] p-4 text-[#173D26]">
            <p className="flex items-center gap-1.5 text-[13px] font-bold"><Sprout className="h-4 w-4 text-[#2A5F3A]" /> Weekly Goal</p>
            <p className="mt-1 text-xs text-[#41584A]">{planned} of 28 meals planned</p>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#2A5F3A]/15" role="progressbar" aria-valuenow={planned} aria-valuemin={0} aria-valuemax={28} aria-label="Meals planned this week">
              <div className="h-full rounded-full bg-[#2A5F3A] transition-all" style={{ width: `${goalPct}%` }} />
            </div>
          </div>

          <Link to="/prep-app/profile" className="mt-4 flex items-center gap-3 rounded-[1.25rem] px-2 py-2 transition-colors hover:bg-white/10">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white font-display text-sm font-bold text-[#2A5F3A]">{initials(displayName)}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{displayName}</span>
              {user.data?.email && <span className="block truncate text-xs text-white/70">{user.data.email}</span>}
            </span>
          </Link>
          <button onClick={signOut} className="mt-1 flex w-full items-center gap-3 rounded-full px-4 py-2 text-sm text-white/80 transition-colors hover:bg-white/10">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#FAF6EE]/90 px-4 py-3 backdrop-blur md:hidden">
        <Link to="/prep-app" aria-label="PlantedAndSimple home"><Logo /></Link>
        <div className="flex items-center gap-1">
          <Link to="/prep-app/profile" className="relative rounded-full p-2 text-[#2A5F3A]" aria-label="Notifications">
            <Bell className="h-5 w-5" />
          </Link>
          <Link
            to="/prep-app/profile"
            aria-label={`Profile — ${displayName}`}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2A5F3A] font-display text-[13px] font-bold text-white ring-2 ring-white"
          >
            {initials(displayName)}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-4 pb-32 pt-4 md:px-8 md:pb-12 md:pt-10">{children}</main>

      {/* Mobile floating bottom nav */}
      <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-5 rounded-[1.75rem] bg-white/95 px-1 py-1.5 shadow-[0_16px_40px_rgba(42,95,58,.18)] ring-1 ring-[#2A5F3A]/10 backdrop-blur md:hidden" aria-label="Main">
        {mobileNav.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            preload="viewport"
            aria-current={isActive(n.to) ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-semibold transition-colors ${isActive(n.to) ? "bg-[#2A5F3A] text-white shadow" : "text-[#41584A]"}`}
          >
            <n.icon className="h-5 w-5" /> {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeader({ eyebrow, title, leaf = true, children }: { eyebrow?: string; title: string; leaf?: boolean; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="eyebrow text-xs font-bold uppercase">{eyebrow}</p>}
        <h1 className="mt-1 flex items-center gap-2 font-display text-[2rem] font-bold leading-tight text-[#173D26] md:text-4xl">
          {title}
          {leaf && <Leaf className="h-6 w-6 flex-none text-[#2A5F3A]" aria-hidden />}
        </h1>
      </div>
      {children}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[1.75rem] border border-dashed border-[#2A5F3A]/25 bg-white px-6 py-10 text-center shadow-[0_10px_30px_rgba(42,95,58,.07)]">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#EAF2E4] text-[#2A5F3A]"><Sprout className="h-7 w-7" /></span>
      <p className="mt-4 font-display text-xl font-bold text-[#173D26]">{title}</p>
      <div className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#5C6E60]">{children}</div>
    </div>
  );
}

export function PrepSkeleton({ label = "Loading your week" }: { label?: string }) {
  return (
    <div className="space-y-5" role="status" aria-label={label}>
      <div className="h-10 w-2/3 animate-pulse rounded-full bg-[#E7DFCE]" />
      <div className="h-64 animate-pulse rounded-[1.5rem] bg-[#E7DFCE]" />
      <div className="grid gap-4 sm:grid-cols-3">{[0,1,2].map((i) => <div key={i} className="h-32 animate-pulse rounded-[1.25rem] bg-white shadow-sm" />)}</div>
      <p className="text-center text-sm font-semibold text-[#41584A]">{label}…</p>
    </div>
  );
}
