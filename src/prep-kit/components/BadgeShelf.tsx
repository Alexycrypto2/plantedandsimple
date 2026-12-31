import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChefHat, Crown, Flame, Heart, Leaf, Lock, Share2, ShoppingBasket, Sprout, Target, Trophy, UtensilsCrossed, Wallet, X, Zap } from "lucide-react";
import { BADGE_CATEGORIES, badgeLevel, computeBadges, longestStreak, readHistory, savings, type Badge } from "../lib/badges";

export interface ShelfInput { plannedMeals: number; prepComplete: boolean; groceryComplete: boolean; favourites: number }

const ICONS: Record<string, typeof Leaf> = { sprout: Sprout, flame: Flame, crown: Crown, bowl: UtensilsCrossed, chef: ChefHat, leaf: Leaf, trophy: Trophy, zap: Zap, target: Target, calendar: CalendarDays, basket: ShoppingBasket, heart: Heart, wallet: Wallet };
export function BadgeIcon({ badge, size = "md" }: { badge: Badge; size?: "tiny" | "md" | "lg" }) {
  const Icon = ICONS[badge.icon] ?? Leaf;
  const cls = size === "tiny" ? "h-7 w-7" : size === "lg" ? "h-24 w-24" : "h-14 w-14";
  const iconCls = size === "tiny" ? "h-3.5 w-3.5" : size === "lg" ? "h-11 w-11" : "h-6 w-6";
  return (
    <span aria-hidden className={`relative grid flex-none place-items-center rounded-full ${cls} ${badge.earned ? "bg-[#2A5F3A] text-[#F5E7C6] ring-2 ring-[#C9A86A]" : "bg-[#EDEAE2] text-[#9AA79D] ring-1 ring-[#DDD8CB]"}`}>
      <Icon className={iconCls} strokeWidth={1.8} />
      {!badge.earned && size !== "tiny" && <Lock className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-white p-0.5 text-[#8A968D]" />}
    </span>
  );
}

export function useBadges(input: ShelfInput) {
  const [badges, setBadges] = useState<Badge[]>([]);
  const [meals, setMeals] = useState(0);
  useEffect(() => {
    const h = readHistory();
    setBadges(computeBadges({ ...input, mealsLogged: h.mealsLogged, goalDays: h.goalDays, bestStreak: longestStreak(h.loggedDates) }));
    setMeals(h.mealsLogged);
  }, [input.plannedMeals, input.prepComplete, input.groceryComplete, input.favourites]);
  return { badges, meals };
}

/** Tiny earned-only row for under the profile name. Locked badges never show here. */
export function TinyBadgeRow({ input, onOpen }: { input: ShelfInput; onOpen: () => void }) {
  const { badges } = useBadges(input);
  const earned = badges.filter((b) => b.earned);
  if (!earned.length) return (
    <button type="button" onClick={onOpen} className="mt-2 text-xs font-bold text-[#2A5F3A] underline decoration-[#C9A86A] decoration-2 underline-offset-4">Earn your first badge →</button>
  );
  return (
    <button type="button" onClick={onOpen} aria-label={`${earned.length} badges earned. View all badges`} className="mt-2 flex items-center gap-1.5">
      {earned.slice(0, 5).map((b) => <BadgeIcon key={b.id} badge={b} size="tiny" />)}
      {earned.length > 5 && <span className="grid h-7 min-w-7 place-items-center rounded-full bg-[#EAF2E4] px-1 text-[11px] font-extrabold text-[#2A5F3A] ring-1 ring-[#C9A86A]/60">+{earned.length - 5}</span>}
      <span className="ml-1 text-[11px] font-bold text-[#41584A]">{earned.length} earned</span>
    </button>
  );
}

function BadgeDetail({ badge, onClose }: { badge: Badge; onClose: () => void }) {
  const [pursued, setPursued] = useState(() => { try { return (JSON.parse(localStorage.getItem("prep-badges-pursued") ?? "[]") as string[]).includes(badge.id); } catch { return false; } });
  const pct = Math.min(100, Math.round((badge.progress / badge.goal) * 100));
  function pursue() {
    try {
      const cur = JSON.parse(localStorage.getItem("prep-badges-pursued") ?? "[]") as string[];
      localStorage.setItem("prep-badges-pursued", JSON.stringify(pursued ? cur.filter((x) => x !== badge.id) : [...new Set([...cur, badge.id])]));
    } catch { /* ignore */ }
    setPursued(!pursued);
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#173D26]/50 p-3 backdrop-blur-sm sm:place-items-center" role="dialog" aria-modal="true" aria-label={badge.title} onClick={onClose}>
      <div className="w-full max-w-md rounded-[1.75rem] bg-[#FAF6EE] p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label="Close" className="float-right grid h-9 w-9 place-items-center rounded-full bg-white text-[#41584A]"><X className="h-4 w-4" /></button>
        <div className="flex justify-center pt-2"><BadgeIcon badge={badge} size="lg" /></div>
        <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[.18em] text-[#A98A4F]">{badge.category} · {badge.xp} XP</p>
        <h3 className="mt-1 font-display text-3xl text-[#173D26]">{badge.title}</h3>
        <p className="mt-2 text-sm text-[#41584A]">{badge.hint}</p>
        <div className="mt-5 text-left">
          <div className="flex justify-between text-xs font-bold text-[#41584A]"><span>Your progress</span><span>{badge.progress} of {badge.goal}</span></div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#E7DFCE]"><div className="h-full rounded-full bg-gradient-to-r from-[#2A5F3A] to-[#C9A86A] transition-all" style={{ width: `${pct}%` }} /></div>
          <p className="mt-3 rounded-2xl bg-white px-4 py-3 text-sm text-[#41584A]"><b className="text-[#173D26]">Tip:</b> {badge.tip}</p>
        </div>
        {badge.earned
          ? <p className="mt-5 rounded-full bg-[#EAF2E4] py-3 text-sm font-extrabold text-[#2A5F3A]">Earned — beautiful work</p>
          : <button type="button" onClick={pursue} className="mt-5 w-full rounded-full bg-[#2A5F3A] py-3.5 text-sm font-extrabold text-white shadow hover:bg-[#234f30]">{pursued ? "Pursuing — tap to stop" : "Pursue this badge →"}</button>}
      </div>
    </div>
  );
}

/** Full gallery: earned in colour, locked grey with progress. */
export function BadgeGallery({ input, open, onClose }: { input: ShelfInput; open: boolean; onClose: () => void }) {
  const { badges, meals } = useBadges(input);
  const [cat, setCat] = useState<(typeof BADGE_CATEGORIES)[number]>("All");
  const [selected, setSelected] = useState<Badge | null>(null);
  const earned = badges.filter((b) => b.earned);
  const { xp, level, into } = badgeLevel(badges);
  const shown = useMemo(() => cat === "All" ? badges : badges.filter((b) => b.category === cat), [badges, cat]);
  const closest = [...badges].filter((b) => !b.earned).sort((a, b) => b.progress / b.goal - a.progress / a.goal).slice(0, 3);
  if (!open) return null;
  const s = savings(meals);
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#FAF6EE]" role="dialog" aria-modal="true" aria-label="All badges">
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl text-[#173D26]">All Badges</h2>
          <button type="button" onClick={onClose} aria-label="Close badges" className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-4 rounded-[1.5rem] border border-[#C9A86A]/40 bg-white p-5 shadow-[0_10px_30px_rgba(42,95,58,.07)]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-display text-2xl text-[#173D26]">{earned.length} of {badges.length} earned</p>
            <p className="text-sm font-bold text-[#A98A4F]">Level {level} · {xp} XP</p>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#E7DFCE]"><div className="h-full rounded-full bg-gradient-to-r from-[#2A5F3A] to-[#C9A86A]" style={{ width: `${into}%` }} /></div>
          {meals > 0 && <p className="mt-3 text-sm text-[#41584A]">{meals} meals logged · about <b className="text-[#173D26]">${s.dollars} saved</b> and <b className="text-[#173D26]">{s.hours}h</b> saved, estimated.</p>}
        </div>
        {closest.length > 0 && (
          <section className="mt-5">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#41584A]">Closest to earning</h3>
            <div className="mt-2 grid gap-2">
              {closest.map((b) => (
                <button key={b.id} type="button" onClick={() => setSelected(b)} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm">
                  <BadgeIcon badge={b} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold text-[#173D26]">{b.title} <span className="font-semibold text-[#41584A]">· {b.progress} of {b.goal}</span></span>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[#E7DFCE]"><span className="block h-full rounded-full bg-gradient-to-r from-[#2A5F3A] to-[#C9A86A]" style={{ width: `${Math.min(100, (b.progress / b.goal) * 100)}%` }} /></span>
                    <span className="mt-1 block truncate text-xs text-[#41584A]">{b.tip}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
        <div className="mt-6 no-scrollbar flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Badge categories">
          {BADGE_CATEGORIES.map((c) => (
            <button key={c} type="button" role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`flex-none rounded-full px-4 py-2 text-sm font-bold transition-colors ${cat === c ? "bg-[#2A5F3A] text-white shadow" : "bg-white text-[#41584A] ring-1 ring-[#2A5F3A]/15"}`}>{c}</button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {shown.map((b) => (
            <button key={b.id} type="button" onClick={() => setSelected(b)} aria-label={b.earned ? `${b.title}, earned` : `${b.title}, locked, ${b.progress} of ${b.goal}`} className={`rounded-[1.25rem] border p-3 text-center transition-transform hover:-translate-y-0.5 ${b.earned ? "border-[#C9A86A]/60 bg-white shadow-[0_10px_28px_rgba(42,95,58,.12)]" : "border-[#E3E7E1] bg-white/70"}`}>
              <span className="flex justify-center"><BadgeIcon badge={b} /></span>
              <span className={`mt-2 block text-xs font-extrabold leading-tight ${b.earned ? "text-[#173D26]" : "text-[#8A968D]"}`}>{b.title}</span>
              {b.earned
                ? <span className="mt-1 block text-[10px] font-extrabold uppercase tracking-wider text-[#A98A4F]">Earned</span>
                : <><span className="mt-2 block h-1 overflow-hidden rounded-full bg-[#E1E6DF]"><span className="block h-full rounded-full bg-[#A8B8AB]" style={{ width: `${(b.progress / b.goal) * 100}%` }} /></span>
                  <span className="mt-1 block text-[10px] font-semibold text-[#98A39A]">{b.progress} / {b.goal}</span></>}
            </button>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-[#41584A]">Earn badges as you prep, save and cook. Savings are estimates, about $8 and 15 minutes per home-prepped meal.</p>
      </div>
      {selected && <BadgeDetail badge={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

/** Bloom celebration overlay — shows anywhere in the app when a badge is newly earned. */
export function BadgeBloom({ badge, onClose }: { badge: Badge; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOpen(true), 60); return () => clearTimeout(t); }, []);
  async function share() {
    const text = `I earned the ${badge.title} badge on PlantedAndSimple Meal Prep.`;
    try { if (navigator.share) await navigator.share({ title: "Badge earned", text, url: `${window.location.origin}/prep` }); } catch { /* dismissed */ }
  }
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-[#173D26]/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Badge earned: ${badge.title}`}>
      <style>{`@keyframes prep-bloom{0%{transform:scale(.3) rotate(-14deg);opacity:0}60%{transform:scale(1.12) rotate(4deg);opacity:1}100%{transform:scale(1) rotate(0);opacity:1}}@keyframes prep-petal{0%{transform:translate(-50%,-50%) rotate(var(--r)) translateY(0) scale(.4);opacity:0}40%{opacity:1}100%{transform:translate(-50%,-50%) rotate(var(--r)) translateY(-118px) scale(1);opacity:0}}`}</style>
      <div className="w-full max-w-sm rounded-[2rem] bg-[#FAF6EE] p-7 text-center shadow-2xl">
        <div className="relative mx-auto h-40 w-40">
          {open && Array.from({ length: 10 }).map((_, i) => (
            <span key={i} aria-hidden className="absolute left-1/2 top-1/2 text-[#C9A86A]" style={{ ["--r" as string]: `${i * 36}deg`, animation: `prep-petal 1.5s ease-out ${i * 0.05}s both` }}>
              <Leaf className="h-6 w-6" />
            </span>
          ))}
          <div className="absolute inset-0 grid place-items-center" style={open ? { animation: "prep-bloom .9s cubic-bezier(.2,1.4,.4,1) both" } : { opacity: 0 }}>
            <BadgeIcon badge={badge} size="lg" />
          </div>
        </div>
        <p className="mt-2 text-[11px] font-extrabold uppercase tracking-[.22em] text-[#A98A4F]">You earned</p>
        <h3 className="mt-1 font-display text-3xl text-[#173D26]">{badge.title}</h3>
        <p className="mt-2 text-sm text-[#41584A]">{badge.hint}. Beautiful work.</p>
        <p className="mt-4 inline-block rounded-full bg-[#EAF2E4] px-4 py-1.5 text-sm font-extrabold text-[#2A5F3A]">+{badge.xp} XP</p>
        <div className="mt-6 grid gap-2">
          <button type="button" onClick={share} className="flex items-center justify-center gap-2 rounded-full bg-[#2A5F3A] py-3.5 text-sm font-extrabold text-white shadow hover:bg-[#234f30]"><Share2 className="h-4 w-4" /> Share</button>
          <button type="button" onClick={onClose} className="rounded-full bg-white py-3.5 text-sm font-extrabold text-[#173D26] ring-1 ring-[#2A5F3A]/15">Keep going →</button>
        </div>
        <p className="mt-4 text-xs text-[#41584A]">Badge added to your profile.</p>
      </div>
    </div>
  );
}

/** Watches for newly earned badges and blooms once, wherever the member is. */
export function BadgeWatcher({ input }: { input: ShelfInput }) {
  const { badges } = useBadges(input);
  const [fresh, setFresh] = useState<Badge | null>(null);
  useEffect(() => {
    if (!badges.length) return;
    let seen: string[] | null = null;
    try { const raw = localStorage.getItem("prep-badges-seen"); seen = raw ? JSON.parse(raw) : null; } catch { seen = null; }
    const earned = badges.filter((b) => b.earned);
    if (seen === null) { try { localStorage.setItem("prep-badges-seen", JSON.stringify(earned.map((b) => b.id))); } catch { /* ignore */ } return; }
    const next = earned.find((b) => !seen!.includes(b.id));
    if (next) {
      try { localStorage.setItem("prep-badges-seen", JSON.stringify(earned.map((b) => b.id))); } catch { /* ignore */ }
      setFresh(next);
    }
  }, [badges]);
  return fresh ? <BadgeBloom badge={fresh} onClose={() => setFresh(null)} /> : null;
}

/** Legacy shelf kept for compatibility: earned-only summary + gallery opener. */
export function BadgeShelf({ input }: { input: ShelfInput; refresh?: unknown }) {
  const [open, setOpen] = useState(false);
  const { badges } = useBadges(input);
  const earned = badges.filter((b) => b.earned).length;
  return (
    <section className="rounded-3xl border border-[#2A5F3A]/10 bg-white p-5 shadow-[0_10px_30px_rgba(42,95,58,.06)]">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-xl text-[#173D26]">Your badges</h2>
        <span className="text-xs font-bold text-[#41584A]">{earned} / {badges.length} earned</span>
      </div>
      <TinyBadgeRow input={input} onOpen={() => setOpen(true)} />
      <button type="button" onClick={() => setOpen(true)} className="mt-4 w-full rounded-full bg-[#FAF6EE] py-3 text-sm font-extrabold text-[#173D26] ring-1 ring-[#C9A86A]/50">View all badges →</button>
      <BadgeGallery input={input} open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
