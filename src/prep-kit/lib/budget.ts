import { inPantry, type GroceryItem } from "@/prep-kit/lib/grocery";

/** Rough US per-item estimate by aisle (same figures the grocery page used). */
const AISLE_PRICE: Record<string, number> = {
  Produce: 2.4,
  "Plant Proteins": 3.2,
  "Grains & Bread": 3.0,
  "Canned & Jarred": 1.8,
  "Sauces & Condiments": 3.6,
  "Spices & Seasonings": 3.4,
  "Nuts, Seeds & Butters": 5.2,
  "Plant Milks & Chilled": 4.0,
  Frozen: 3.4,
  "Baking & Sweeteners": 4.2,
  Other: 3.0,
};

/** Estimated cost of the items still to buy (pantry items excluded). */
export function estimateGrocery(items: GroceryItem[], pantryNames: string[]): number {
  return items
    .filter((i) => !inPantry(i, pantryNames))
    .reduce((sum, i) => sum + (AISLE_PRICE[i.aisle] ?? 3), 0);
}

const BUDGET_KEY = "prep-weekly-budget";
export const DEFAULT_BUDGET = 85;

export function readBudget(): number {
  try {
    return Number(localStorage.getItem(BUDGET_KEY)) || DEFAULT_BUDGET;
  } catch {
    return DEFAULT_BUDGET;
  }
}

export function saveBudget(v: number): void {
  try {
    localStorage.setItem(BUDGET_KEY, String(v));
  } catch {
    /* storage unavailable */
  }
}
