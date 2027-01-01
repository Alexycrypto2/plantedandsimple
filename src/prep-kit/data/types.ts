export type RecipeCategory = "breakfast" | "lunch" | "dinner" | "meal-prep" | "snack";

export interface Recipe {
  id: string;
  num: number;
  title: string;
  category: RecipeCategory | string;
  description: string;
  nutrition: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
  prep: string;
  cook: string;
  totalMinutes: number;
  serves: string;
  level: string;
  mealPrep: boolean;
  freezer: boolean;
  proteins: string[];
  why: string[];
  ingredients: string[];
  steps: string[];
  /** Per-step photos synced from the site recipe (null = no distinct photo
   *  for that step: hero on first/last step, clean panel in between). */
  stepImages?: Array<string | null>;
  stepTitles?: Array<string | null>;
  storage: { fridge?: string; freezer?: string; reheat?: string };
  tips: { substitutions?: string; serving?: string; variations?: string };
  cookbookPage: number;
  image: string;
  /** cookbook slug this recipe belongs to ("core" = built-in, "site" = synced site recipe) */
  cookbook?: string;
  /** Converter extras for site-synced recipes: mode tags, estimated budget
   *  level, original site tags, and merged grocery items by aisle. */
  modes?: string[];
  budgetLevel?: "low" | "medium" | "high";
  tags?: string[];
  groceryItems?: Array<{ item: string; aisle: string; quantities: string[]; optional: boolean }>;
}

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
export const DAY_LABEL: Record<Day, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday",
};
export const SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type Slot = (typeof SLOTS)[number];
export type PlanSlots = Partial<Record<Day, Partial<Record<Slot, string | null>>>>;
