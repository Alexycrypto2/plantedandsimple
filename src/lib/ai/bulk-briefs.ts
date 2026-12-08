type SharedRecipeBrief = {
  mealType?: string;
  servings?: string;
  maxMinutes?: number;
  difficulty?: string;
};

const COURSE_ALIASES: Record<string, string> = {
  breakfast: "Breakfast", brunch: "Breakfast", lunch: "Lunch", dinner: "Dinner",
  dessert: "Dessert", snack: "Snack", snacks: "Snack", appetizer: "Appetizer",
  appetizers: "Appetizer", side: "Side", sides: "Side", drink: "Drink", drinks: "Drink",
};

function inferredCourse(title: string): string {
  const text = title.toLowerCase();
  if (/\b(drink|punch|eggnog|smoothie|lemonade|juice|latte|cocktail)\b/.test(text)) return "Drink";
  if (/\b(cookie|brownie|cake|cheesecake|dessert|truffle|muffin|banana bread|sweet treat|pudding)\b/.test(text)) return "Dessert";
  if (/\b(appetizer|appetizers|dip|bite|bites|party snack|snack|snacks|charcuterie)\b/.test(text)) return "Appetizer";
  if (/\b(breakfast|pancake|waffle|oatmeal|overnight oats|breakfast burrito|breakfast casserole|granola)\b/.test(text)) return "Breakfast";
  if (/\b(lunch|sandwich|wrap|lunch bowl)\b/.test(text)) return "Lunch";
  if (/\b(side dish|side dishes|vegetable side)\b/.test(text)) return "Side";
  return "Dinner";
}

function inferredRecipeTime(title: string): number {
  const text = title.toLowerCase();
  if (/\b(slow cooker|crockpot)\b/.test(text)) return 240;
  if (/\b(cinnamon rolls?|yeast bread|sourdough|focaccia)\b/.test(text)) return 150;
  if (/\b(lasagna|cheesecake|layer cake)\b/.test(text)) return 75;
  if (/\b(casserole|bake)\b/.test(text)) return 55;
  if (/\b(chili|soup|stew|curry)\b/.test(text)) return 45;
  if (/\b(sheet.?pan|tray.?bake)\b/.test(text)) return 45;
  if (/\b(burrito|enchilada|stuffed)\b/.test(text)) return 40;
  if (/\b(cookie|brownie|muffin|scone)\b/.test(text)) return 40;
  if (/\b(pasta|noodle|risotto)\b/.test(text)) return 35;
  if (/\b(pancake|waffle|toast|oatmeal|salad|sandwich|wrap)\b/.test(text)) return 25;
  if (/\b(drink|punch|eggnog|smoothie|lemonade|juice)\b/.test(text)) return 15;
  if (/\b(dip|bite|appetizer|snack)\b/.test(text)) return 30;
  return 35;
}

function inferredServings(title: string): string {
  const text = title.toLowerCase();
  if (/\b(cookie|truffle|energy ball|brownie|bite|appetizer|dip|snack)\b/.test(text)) return "8";
  if (/\b(cake|cheesecake|pie|loaf|bread)\b/.test(text)) return "10";
  if (/\b(punch|eggnog|lemonade|juice)\b/.test(text)) return "6";
  return "4";
}

function inferredDifficulty(title: string): string {
  return /\b(cheesecake|lasagna|cinnamon rolls?|puff pastry|croissant|layer cake|sourdough)\b/i.test(title)
    ? "moderate"
    : "easy";
}

function fieldNumber(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const match = value.match(/\d{1,3}/);
  if (!match) return undefined;
  const number = Number(match[0]);
  return Number.isFinite(number) && number > 0 ? number : undefined;
}

function normalizedCourse(value: string | undefined): string | undefined {
  if (!value?.trim()) return undefined;
  const key = value.trim().toLowerCase();
  return COURSE_ALIASES[key] ?? value.trim();
}

export function parseRecipeQueueLine(line: string, shared: SharedRecipeBrief) {
  const [rawTitle = "", rawCourse, rawServings, rawTime, rawDifficulty] = line.split("|").map((part) => part.trim());
  const title = rawTitle || line.trim();
  const explicitCourse = normalizedCourse(rawCourse);
  const explicitServings = fieldNumber(rawServings);
  const explicitTime = fieldNumber(rawTime);
  const explicitDifficulty = rawDifficulty?.trim();
  const sharedCourse = shared.mealType?.trim();
  const sharedServings = fieldNumber(shared.servings);
  const sharedTime = shared.maxMinutes;
  const sharedDifficulty = shared.difficulty?.trim();
  const courseOverride = sharedCourse && !["auto", "auto-detect"].includes(sharedCourse.toLowerCase())
    ? sharedCourse
    : undefined;
  const servingOverride = sharedServings;
  const timeOverride = sharedTime && sharedTime > 0 ? sharedTime : undefined;
  const difficultyOverride = sharedDifficulty && !["auto", "auto-detect"].includes(sharedDifficulty.toLowerCase())
    ? sharedDifficulty
    : undefined;

  return {
    idea: title,
    mealType: explicitCourse ?? normalizedCourse(courseOverride) ?? inferredCourse(title),
    servings: String(explicitServings ?? servingOverride ?? Number(inferredServings(title))),
    maxMinutes: explicitTime ?? timeOverride ?? inferredRecipeTime(title),
    difficulty: explicitDifficulty || difficultyOverride || inferredDifficulty(title),
  };
}

type SharedBlogBrief = {
  category?: string;
  keywords?: string;
  wordCount?: number;
};

function inferredBlogCategory(title: string): string {
  const text = title.toLowerCase();
  if (/\b(drink|drinks|punch|eggnog|beverage|cocktail)\b/.test(text)) return "Drinks";
  if (/\b(dessert|desserts|cookie|cookies|cake|brownie|treat|sweet)\b/.test(text)) return "Desserts";
  if (/\b(breakfast|brunch|pancake|waffle)\b/.test(text)) return "Breakfast";
  if (/\b(appetizer|appetizers|snack|snacks|party food|charcuterie)\b/.test(text)) return "Appetizers";
  if (/\b(meal prep|meal plan|weekly plan|make-ahead)\b/.test(text)) return "Meal Prep";
  if (/\b(lunch|sandwich|wrap)\b/.test(text)) return "Lunch";
  if (/\b(dinner|supper|lasagna|pasta|casserole|chili|soup)\b/.test(text)) return "Dinner";
  return "Vegan Recipes";
}

function categoryFromList(candidate: string, categories: string[]): string {
  const target = candidate.toLowerCase();
  const match = categories.find((category) => {
    const value = category.toLowerCase();
    return value === target || value.includes(target) || target.includes(value);
  });
  return match ?? candidate;
}

function inferredKeyword(title: string): string {
  return title
    .replace(/^\s*\d{1,2}\s+/, "")
    .replace(/[–—:|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function inferredWordCount(title: string): number {
  const text = title.toLowerCase();
  if (/\b(how to|guide|technique|tips|nutrition|nutrients|healthy)\b/.test(text)) return 1700;
  if (/\b(meal prep|meal plan|weekly plan|make-ahead)\b/.test(text)) return 1600;
  if (/\b(ideas|recipes|best|roundup|collection|ways)\b/.test(text)) return 1800;
  if (/\b(recipe|soup|pasta|casserole|cake|cookies|dinner|breakfast)\b/.test(text)) return 1400;
  return 1500;
}

export function parseBlogQueueLine(line: string, shared: SharedBlogBrief, categories: string[] = []) {
  const [rawTitle = "", rawKeyword, rawCategory, rawWordCount] = line.split("|").map((part) => part.trim());
  const title = rawTitle || line.trim();
  const explicitWordCount = fieldNumber(rawWordCount);
  const mainKeyword = rawKeyword || inferredKeyword(title);
  const sharedKeywords = shared.keywords?.split(",").map((keyword) => keyword.trim()).filter(Boolean) ?? [];
  const secondaryKeywords = Array.from(new Set([mainKeyword, ...sharedKeywords].filter(Boolean))).join(", ");
  const autoCategory = inferredBlogCategory(title);
  const category = rawCategory || shared.category?.trim() || categoryFromList(autoCategory, categories);
  const wordCount = explicitWordCount ?? (shared.wordCount && shared.wordCount !== 1500 ? shared.wordCount : inferredWordCount(title));

  return { topic: title, primaryKeyword: mainKeyword, secondaryKeywords, category, wordCount };
}