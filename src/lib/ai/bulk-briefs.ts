import { detectBlogFormat, titleItemCount, type BlogFormatId } from "./blog-formats";

export type RecipeQueueLine = {
  title: string;
  course?: string;
  servings?: string;
  maxMinutes?: number;
  difficulty?: "easy" | "medium" | "advanced";
};

const COURSE_ALIASES: Record<string, string> = {
  appetizer: "Appetizer",
  appetizers: "Appetizer",
  beverage: "Drink",
  beverages: "Drink",
  drinks: "Drink",
  mains: "Dinner",
  sides: "Side",
  soups: "Soup",
  salads: "Salad",
  desserts: "Dessert",
};

export function normalizeRecipeCourse(value: string): string | undefined {
  const clean = value.trim();
  if (!clean || /^auto$/i.test(clean)) return undefined;
  const alias = COURSE_ALIASES[clean.toLowerCase()];
  if (alias) return alias;
  const known = ["Breakfast", "Brunch", "Lunch", "Dinner", "Meal Prep", "Snack", "Dessert", "Drink", "Side", "Soup", "Salad", "Appetizer"];
  return known.find((course) => course.toLowerCase() === clean.toLowerCase()) ?? clean;
}

function parseMinutes(value: string): number | undefined {
  const clean = value.trim().toLowerCase();
  if (!clean || clean === "auto") return undefined;
  const hourMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:h|hours?|hrs?)\b/);
  const minuteMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|m)\b/);
  const hours = hourMatch?.[1] ? Number(hourMatch[1]) : 0;
  const minutes = minuteMatch?.[1] ? Number(minuteMatch[1]) : 0;
  const total = hours * 60 + minutes;
  if (total > 0) return Math.min(240, Math.max(5, Math.round(total)));
  if (/^\d+(?:\.\d+)?$/.test(clean)) return Math.min(240, Math.max(5, Math.round(Number(clean)));
  return undefined;
}

function normalizeDifficulty(value: string): RecipeQueueLine["difficulty"] {
  const clean = value.trim().toLowerCase();
  if (!clean || clean === "auto") return undefined;
  if (["easy", "beginner", "simple"].includes(clean)) return "easy";
  if (["medium", "moderate", "intermediate"].includes(clean)) return "medium";
  if (["advanced", "hard", "challenging"].includes(clean)) return "advanced";
  return undefined;
}

/** Parse `Title | Course | Servings | Total minutes | Difficulty` (all overrides optional). */
export function parseRecipeQueueLine(line: string): RecipeQueueLine {
  const parts = line.split("|").map((part) => part.trim());
  const title = parts[0] ?? "";
  const secondCourse = parts[1] ? normalizeRecipeCourse(parts[1]) : undefined;
  const fourthCourse = parts[3] ? normalizeRecipeCourse(parts[3]) : undefined;
  const legacyOrder = !secondCourse && Boolean(fourthCourse);
  const course = legacyOrder ? fourthCourse : secondCourse;
  const servings = parts[legacyOrder ? 1 : 2]?.trim();
  const maxMinutes = parseMinutes(parts[legacyOrder ? 2 : 3] ?? "");
  const difficulty = normalizeDifficulty(parts[legacyOrder ? 4 : 4] ?? "");

  return {
    title,
    ...(course ? { course } : {}),
    ...(servings && !/^auto$/i.test(servings) ? { servings } : {}),
    ...(maxMinutes ? { maxMinutes } : {}),
    ...(difficulty ? { difficulty } : {}),
  };
}

/** Return a confident course hint; unknown dishes stay on AI inference rather than defaulting to dinner. */
export function inferRecipeCourse(title: string): string | undefined {
  const text = title.toLowerCase();
  if (/\b(punch|eggnog|smoothie|lemonade|juice|latte|beverage|drink|mocktail|cocktail)\b/.test(text)) return "Drink";
  if (/\b(dessert|cookies?|brownies?|cake|cheesecake|cupcakes?|truffles?|fudge|pie|tart|pastry|cinnamon rolls?|sweet treats?)\b/.test(text)) return "Dessert";
  if (/\b(breakfast|brunch|pancakes?|waffles?|oatmeal|overnight oats|breakfast burritos?|tofu scramble)\b/.test(text)) return "Breakfast";
  if (/\b(soups?|chowders?|bisques?)\b/.test(text)) return "Soup";
  if (/\b(salads?)\b/.test(text)) return "Salad";
  if (/\b(appetizers?|dips?|bites|charcuterie|finger food)\b/.test(text)) return "Appetizer";
  if (/\b(snacks?|energy balls?)\b/.test(text)) return "Snack";
  if (/\b(dinner|lasagna|casseroles?|chili|stews?|curry|pasta|sheet[- ]pan|crockpot|slow cooker|main course)\b/.test(text)) return "Dinner";
  return undefined;
}

export type BlogQueueLine = {
  title: string;
  keyword?: string;
  category?: string;
};

/** Parse `Title | Primary keyword | Category`; blank trailing fields are left for auto-detection. */
export function parseBlogQueueLine(line: string): BlogQueueLine {
  const [title = "", keyword = "", category = ""] = line.split("|").map((part) => part.trim());
  return {
    title,
    ...(keyword && !/^auto$/i.test(keyword) ? { keyword } : {}),
    ...(category && !/^auto$/i.test(category) ? { category } : {}),
  };
}

export function resolveBlogKeywords(title: string, lineKeyword: string | undefined, globalKeywords: string) {
  const lineTerms = (lineKeyword ?? "").split(",").map((term) => term.trim()).filter(Boolean);
  const globalTerms = globalKeywords.split(",").map((term) => term.trim()).filter(Boolean);
  const primaryKeyword = lineTerms[0] || globalTerms[0] || extractPrimaryKeyword(title);
  const secondaryTerms = [
    ...lineTerms.slice(1),
    ...(lineTerms.length > 0 ? globalTerms : globalTerms.slice(1)),
  ].filter((term) => term.toLowerCase() !== primaryKeyword.toLowerCase());
  const secondaryKeywords = Array.from(new Set(secondaryTerms)).join(", ");
  return {
    primaryKeyword,
    ...(secondaryKeywords ? { secondaryKeywords } : {}),
  };
}

/** Pulls the keyword-first phrase when available, otherwise cleans a numbered title into a useful query. */
export function extractPrimaryKeyword(title: string): string {
  const head = title.split(":")[0]?.trim() || title.trim();
  const cleaned = head
    .replace(/^\d{1,2}\s+/, "")
    .replace(/\b(?:easy|quick|simple|cozy|best|top|high[- ]protein|healthy|ultimate)\b/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s:–—-]+|[\s:–—-]+$/g, "")
    .trim();
  return (cleaned || title.trim()).slice(0, 120);
}

export function inferBlogCategory(title: string): string {
  const text = title.toLowerCase();
  if (/\b(drinks?|beverages?|punch|eggnog|mocktails?)\b/.test(text)) return "Drinks";
  if (/\b(desserts?|cookies?|brownies?|cakes?|cheesecakes?|cupcakes?|treats?|sweets?)\b/.test(text)) return "Desserts";
  if (/\b(breakfast|brunch|pancakes?|waffles?|oats?)\b/.test(text)) return "Breakfast";
  if (/\b(appetizers?|starters?|dips?|bites|charcuterie)\b/.test(text)) return "Appetizers";
  if (/\b(soups?|stews?|chili|chowders?)\b/.test(text)) return "Soups";
  if (/\b(salads?)\b/.test(text)) return "Salads";
  if (/\b(meal[- ]?prep|weekly plan|batch cooking)\b/.test(text)) return "Meal Prep";
  if (/\b(nutrition|protein|iron|calcium|b12|budget)\b/.test(text)) return "Nutrition";
  if (/\b(dinner|lasagna|casseroles?|pasta|sheet[- ]pan|crockpot|chili)\b/.test(text)) return "Dinner";
  return "Recipes";
}

export function autoBlogWordCount(title: string): { format: BlogFormatId; words: number } {
  const format = detectBlogFormat(title);
  const count = titleItemCount(title);
  if (format === "roundup" && count) return { format, words: Math.min(3200, Math.max(1600, 1100 + count * 120)) };
  const wordsByFormat: Record<BlogFormatId, number> = {
    hero_recipe: 1500,
    roundup: 1900,
    how_to: 1400,
    meal_prep: 1900,
    nutrition_guide: 1700,
    holiday_menu: 2100,
  };
  return { format, words: wordsByFormat[format] };
}