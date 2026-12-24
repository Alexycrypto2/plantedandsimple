import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Home, BookOpen, CalendarDays, ShoppingBasket, ChefHat, Archive, Lightbulb, User, LogOut, Heart, Leaf } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

const NAV = [
  { to: "/prep-app", label: "Home", icon: Home, mobile: true },
  { to: "/prep-app/planner", label: "Planner", icon: CalendarDays, mobile: true },
  { to: "/prep-app/recipes", label: "Recipes", icon: BookOpen, mobile: true },
  { to: "/prep-app/grocery", label: "Grocery", icon: ShoppingBasket, mobile: true },
  { to: "/prep-app/kitchen", label: "Prep", icon: ChefHat, mobile: true },
  { to: "/prep-app/pantry", label: "Pantry", icon: Archive, mobile: false },
  { to: "/prep-app/plans", label: "Saved weeks", icon: CalendarDays, mobile: false },
  { to: "/prep-app/guides", label: "Guides & smoothies", icon: Lightbulb, mobile: false },
  { to: "/prep-app/profile", label: "Profile", icon: User, mobile: false },
] as const;

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`flex items-center gap-2 font-display text-lg font-extrabold tracking-tight ${light ? "text-primary-foreground" : "text-[#2A5F3A]"}`}>
      <span className={`flex h-8 w-8 items-center justify-center rounded-full ${light ? "bg-primary-foreground/15" : "bg-[#2A5F3A] text-white"}`}><Leaf className="h-4 w-4" /></span>
      Planted<span className="text-gold">&</span>Simple
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (l) => l.pathname });
  const isActive = (to: string) => (to === "/prep-app" ? pathname === to : pathname === to || pathname.startsWith(`${to}/`));
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/prep", replace: true });
  }
  return (
    <div className="prep-shell min-h-screen bg-[#FAF6EE] text-[#1E2B22] md:pl-64">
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
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-[#2A5F3A] p-5 text-primary-foreground md:flex">
        <Link to="/prep-app" className="mb-1"><Logo light /></Link>
        <Link to="/" className="mb-6 text-xs text-primary-foreground/70 underline">← Back to the shop</Link>
        <p className="mb-8 text-xs text-primary-foreground/70">Meal Prep Assistant</p>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              preload="intent"
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${isActive(n.to) ? "bg-white font-bold text-[#173D26] shadow" : "text-primary-foreground/85 hover:bg-primary-foreground/10"}`}
            >
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          ))}
        </nav>
        <button onClick={signOut} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-primary-foreground/80 hover:bg-primary-foreground/10">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#FAF6EE]/90 px-4 py-3 backdrop-blur md:hidden">
        <Link to="/prep-app"><Logo /></Link>
        <div className="flex gap-1">
          <Link to="/prep-app/pantry" className="rounded-full p-2 text-primary" aria-label="Pantry"><Archive className="h-5 w-5" /></Link>
          <Link to="/prep-app/guides" className="rounded-full p-2 text-primary" aria-label="Guides"><Lightbulb className="h-5 w-5" /></Link>
          <Link to="/prep-app/recipes" search={{ fav: true }} className="rounded-full p-2 text-primary" aria-label="Favourites"><Heart className="h-5 w-5" /></Link>
          <Link to="/prep-app/profile" className="rounded-full p-2 text-primary" aria-label="Profile"><User className="h-5 w-5" /></Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-32 pt-4 md:px-8 md:pb-12 md:pt-10">{children}</main>

      <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-5 rounded-[1.75rem] border border-[#2A5F3A]/10 bg-white/95 px-1 py-1.5 shadow-[0_16px_40px_rgba(42,95,58,.18)] backdrop-blur md:hidden">
        {NAV.filter((n) => n.mobile).map((n) => (
          <Link
            key={n.to}
            to={n.to}
            preload="intent"
            className={`flex flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-semibold ${isActive(n.to) ? "bg-[#2A5F3A] text-white shadow" : "text-[#41584A]"}`}
          >
            <n.icon className="h-5 w-5" /> {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1 text-[2rem] font-bold leading-tight text-[#173D26] md:text-4xl">{title}</h1>
      </div>
      {children}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[1.75rem] border border-dashed border-[#2A5F3A]/25 bg-white p-8 text-center shadow-[0_10px_30px_rgba(42,95,58,.07)]">
      <p className="font-display text-lg font-bold text-primary">{title}</p>
      <div className="mt-2 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}
