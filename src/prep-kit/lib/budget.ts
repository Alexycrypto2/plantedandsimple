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

/** The budget the user set themselves, or null if they have not set one yet.
 *  No budget set means no over/under warning — never judge a first week
 *  against an invented default. Saved budgets are returned untouched. */
export function readBudget(): number | null {
  try {
    const v = Number(localStorage.getItem(BUDGET_KEY));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

/** Realistic starting suggestion from the user's own estimate, rounded up to $10. */
export function suggestedBudget(estimate: number): number {
  return Math.max(50, Math.ceil(estimate / 10) * 10);
}

export function saveBudget(v: number): void {
  try {
    localStorage.setItem(BUDGET_KEY, String(v));
  } catch {
    /* storage unavailable */
  }
}
