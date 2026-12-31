/** Achievement badges and estimated savings for Meal Prep members (pure logic, browser storage read separately). */
export const SAVED_PER_MEAL_USD = 8; // estimate vs. takeout
export const MINUTES_SAVED_PER_MEAL = 15; // estimate from batch cooking

export interface BadgeStats {
  mealsLogged: number; bestStreak: number; goalDays: number; plannedMeals: number;
  prepComplete: boolean; groceryComplete: boolean; favourites: number;
}
export type BadgeCategory = "Streaks" | "Cooking" | "Budget" | "Waste" | "Variety" | "Prep";
export interface Badge { id: string; icon: string; title: string; hint: string; tip: string; category: BadgeCategory; xp: number; progress: number; goal: number; earned: boolean }

type Def = { id: string; icon: string; title: string; hint: string; tip: string; category: BadgeCategory; xp: number; goal: number; get: (s: BadgeStats) => number };
const DEFS: Def[] = [
  { id: "first-prep", icon: "sprout", title: "First Prep", hint: "Tick off your first meal", tip: "Cook one planned meal and tick it on Home.", category: "Prep", xp: 20, goal: 1, get: (s) => s.mealsLogged },
  { id: "streak-3", icon: "flame", title: "On a Roll", hint: "3-day streak", tip: "Tick a meal three days in a row.", category: "Streaks", xp: 30, goal: 3, get: (s) => s.bestStreak },
  { id: "streak-7", icon: "flame", title: "7-Day Streak", hint: "7-day streak", tip: "Prep on Sunday to keep the streak alive.", category: "Streaks", xp: 50, goal: 7, get: (s) => s.bestStreak },
  { id: "streak-30", icon: "crown", title: "30-Day Streak", hint: "30-day streak", tip: "Small daily ticks beat one big effort.", category: "Streaks", xp: 150, goal: 30, get: (s) => s.bestStreak },
  { id: "meals-5", icon: "bowl", title: "5 Bowls", hint: "Log 5 meals", tip: "Try a new grain bowl this week.", category: "Cooking", xp: 30, goal: 5, get: (s) => s.mealsLogged },
  { id: "meals-25", icon: "chef", title: "25 Meals", hint: "Log 25 meals", tip: "Keep ticking meals as you eat them.", category: "Cooking", xp: 60, goal: 25, get: (s) => s.mealsLogged },
  { id: "meals-50", icon: "leaf", title: "Plant Pioneer", hint: "Log 50 meals", tip: "You are building a real habit now.", category: "Cooking", xp: 100, goal: 50, get: (s) => s.mealsLogged },
  { id: "meals-100", icon: "trophy", title: "100 Meals", hint: "Log 100 meals", tip: "One week at a time gets you here.", category: "Cooking", xp: 200, goal: 100, get: (s) => s.mealsLogged },
  { id: "protein-1", icon: "zap", title: "Protein Pro", hint: "Hit your protein goal once", tip: "Add tofu, tempeh or lentils to one day.", category: "Variety", xp: 30, goal: 1, get: (s) => s.goalDays },
  { id: "protein-7", icon: "zap", title: "Protein Habit", hint: "Hit your protein goal on 7 days", tip: "Anchor every dinner with a protein.", category: "Variety", xp: 80, goal: 7, get: (s) => s.goalDays },
  { id: "protein-30", icon: "target", title: "Protein Legend", hint: "Hit your protein goal on 30 days", tip: "Plan protein first, sides second.", category: "Variety", xp: 180, goal: 30, get: (s) => s.goalDays },
  { id: "planner-7", icon: "calendar", title: "Week Planned", hint: "Plan 7 meals in one week", tip: "Load a mode week in Planner.", category: "Prep", xp: 30, goal: 7, get: (s) => s.plannedMeals },
  { id: "planner-21", icon: "calendar", title: "Master Planner", hint: "Plan 21 meals in one week", tip: "Fill breakfast, lunch and dinner.", category: "Prep", xp: 80, goal: 21, get: (s) => s.plannedMeals },
  { id: "planner-28", icon: "calendar", title: "Full Week", hint: "Plan all 28 meals and snacks", tip: "Add snacks to finish the week.", category: "Prep", xp: 120, goal: 28, get: (s) => s.plannedMeals },
  { id: "batch-boss", icon: "chef", title: "Batch Boss", hint: "Finish every prep-day step", tip: "Use Prep Day Done buttons step by step.", category: "Prep", xp: 60, goal: 1, get: (s) => (s.prepComplete ? 1 : 0) },
  { id: "grocery", icon: "basket", title: "Grocery Guru", hint: "Tick your whole grocery list", tip: "Shop your pantry first, then tick items off.", category: "Waste", xp: 50, goal: 1, get: (s) => (s.groceryComplete ? 1 : 0) },
  { id: "favourites-5", icon: "heart", title: "Recipe Fan", hint: "Save 5 favourite recipes", tip: "Tap the heart on recipes you love.", category: "Variety", xp: 30, goal: 5, get: (s) => s.favourites },
  { id: "favourites-15", icon: "heart", title: "Variety Explorer", hint: "Save 15 favourite recipes", tip: "Save one new recipe each week.", category: "Variety", xp: 80, goal: 15, get: (s) => s.favourites },
  { id: "saver-50", icon: "wallet", title: "Budget Saver", hint: "Save an estimated $50 vs takeout", tip: "Plan your list before shopping to stay on track.", category: "Budget", xp: 60, goal: 50, get: (s) => s.mealsLogged * SAVED_PER_MEAL_USD },
  { id: "saver-200", icon: "wallet", title: "Smart Saver", hint: "Save an estimated $200 vs takeout", tip: "Beans and lentils keep weeks cheap.", category: "Budget", xp: 150, goal: 200, get: (s) => s.mealsLogged * SAVED_PER_MEAL_USD },
];
export const BADGE_CATEGORIES: ("All" | BadgeCategory)[] = ["All", "Streaks", "Cooking", "Budget", "Waste", "Variety", "Prep"];
export function badgeLevel(badges: Badge[]) { const xp = badges.filter((b) => b.earned).reduce((n, b) => n + b.xp, 0); return { xp, level: Math.floor(xp / 100) + 1, into: xp % 100 }; }

export function computeBadges(s: BadgeStats): Badge[] {
  return DEFS.map((d) => { const v = d.get(s); return { id: d.id, icon: d.icon, title: d.title, hint: d.hint, tip: d.tip, category: d.category, xp: d.xp, goal: d.goal, progress: Math.min(v, d.goal), earned: v >= d.goal }; });
}

/** Longest run of consecutive ISO dates (YYYY-MM-DD). */
export function longestStreak(dates: string[]): number {
  const days = [...new Set(dates)].map((d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5).sort((a, b) => a - b);
  let best = 0, run = 0;
  days.forEach((d, i) => { run = i > 0 && d - days[i - 1]! === 1 ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}

export function savings(mealsLogged: number) {
  return { dollars: mealsLogged * SAVED_PER_MEAL_USD, hours: Math.round((mealsLogged * MINUTES_SAVED_PER_MEAL) / 6) / 10 };
}

/** Reads the member's local history (meal ticks + protein-goal days) from browser storage. */
export function readHistory(): { mealsLogged: number; loggedDates: string[]; goalDays: number } {
  let mealsLogged = 0, goalDays = 0; const loggedDates: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i) ?? "";
    if (k.startsWith("prep-eaten-")) {
      try { const n = (JSON.parse(localStorage.getItem(k) ?? "[]") as string[]).length; if (n) { mealsLogged += n; loggedDates.push(k.slice(11)); } } catch { /* ignore */ }
    } else if (k.startsWith("prep-goal-")) goalDays++;
  }
  return { mealsLogged, loggedDates, goalDays };
}
