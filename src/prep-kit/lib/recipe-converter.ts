// Site recipe -> prep app Recipe converter (Jan 1 mode rules, retested on same 10).
// Integrated in prep-library.server.ts: it resolves hero_image_id via the media
// table and only serves rows whose quality.verdict === "pass" (broken = held).
import type { Recipe } from "../data/types";
import { aisleFor, type Aisle } from "./grocery";

export interface SiteRecipe {
  slug: string; title: string; description?: string | null;
  ingredients?: Array<string | { group?: string | null; items?: string[] }> | null;
  instructions?: Array<string | { title?: string | null; body?: string; image_url?: string | null; image_id?: string | null }> | null;
  nutrition?: Array<{ label: string; value: string }> | null;
  tips?: string[] | null; prep_minutes?: number | null; cook_minutes?: number | null;
  servings?: string | null; difficulty?: string | null; tags?: string[] | null;
  hero_image_id?: string | null;
}
export interface ParsedIngredient {
  raw: string; group: string | null; amount: string | null; unit: string | null;
  item: string; note: string | null; aisle: Aisle; optional: boolean;
}
export type PrepMode = "Budget Vegan" | "High-Protein Vegan" | "Beginner/Veganuary" | "Family Vegan";
export interface ConvertedRecipe {
  recipe: Recipe; parsedIngredients: ParsedIngredient[]; modes: PrepMode[];
  budgetLevel: "low" | "medium" | "high"; proteinAnchor: string | null;
  isDessert: boolean; beginnerBlockers: string[];
  budgetSignals: { cheapAnchor: boolean; cheapStaples: string[]; expensiveStrong: string[];
                   expensiveMild: string[]; estimated: true };
  groceryItems: Array<{ item: string; aisle: Aisle; quantities: string[]; optional: boolean }>;
  quality: { verdict: "pass" | "hold"; holds: string[]; warnings: string[] };
}

const UNITS = "(?:cups?|tbsp|tsp|tablespoons?|teaspoons?|oz|ounces?|lbs?|pounds?|kg|g|grams?|ml|l|litres?|liters?|cans?|blocks?|packages?|pkg|cloves?|pinch(?:es)?|handfuls?|bunch(?:es)?|scoops?|slices?|heads?|stalks?|sprigs?|inch(?:es)?|cm|large|medium|small)";
const QTY = "(?:\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:\\.\\d+)?|[¼½¾⅓⅔⅛])";
const ING_RE = new RegExp(`^\\s*(${QTY}(?:\\s*[-–]\\s*${QTY})?)?\\s*(${UNITS})?\\b\\.?\\s*(?:\\(([^)]*)\\)\\s*)?(.*)$`, "i");
const JUICE_RE = new RegExp(`^\\s*(?:juice(?:\\s+and\\s+zest)?\\s+of|zest\\s+of)\\s+(${QTY})\\s+(.*)$`, "i");

export function parseIngredient(line: string, group: string | null): ParsedIngredient {
  const raw = line.trim();
  let amount: string | null = null, unit: string | null = null, alt: string | null = null, rest = raw;
  const juice = raw.match(JUICE_RE);
  if (juice) { amount = juice[1] ?? null; rest = `${juice[2] ?? ""} (juice)`; }
  else {
    const m = raw.match(ING_RE);
    if (m && (m[1] || m[2])) { amount = m[1] ?? null; unit = m[2]?.toLowerCase() ?? null; alt = m[3] ?? null; rest = m[4] ?? raw; }
  }
  rest = rest.trim().replace(/^of\s+/i, "")
    .replace(new RegExp(`^/\\s*${QTY}\\s*(?:${UNITS})\\b\\.?\\s*`, "i"), "");
  const [itemPart, ...noteParts] = rest.split(",");
  const item = (itemPart ?? "").replace(/\(.*?\)/g, "").trim().replace(/\.$/, "");
  const note = [alt, noteParts.join(",").trim()].filter(Boolean).join("; ") || null;
  return { raw, group, amount, unit, item, note, aisle: aisleFor(item || raw),
           optional: /\boptional\b|to taste|for serving|for garnish|to serve|wedges$/i.test(raw) };
}

const ANCHORS: Array<[string, string[], boolean]> = [
  ["tofu", ["tofu"], true], ["tempeh", ["tempeh"], false], ["seitan", ["seitan"], false],
  ["lentil", ["lentil"], true], ["chickpea", ["chickpea"], true], ["edamame", ["edamame"], false],
  ["bean", ["black bean", "white bean", "cannellini", "butter bean", "kidney bean", "pinto bean", "beans"], true],
  ["split pea", ["split pea"], true], ["peanut", ["peanut"], true], ["hemp", ["hemp"], false],
  ["chia", ["chia"], false], ["quinoa", ["quinoa"], false], ["protein powder", ["protein powder"], false],
];
// Budget heuristic (Jan 1, estimated): low = cheap anchor + no strong-expensive +
// at most 1 mild-premium. High = 2+ strong, 1 strong + 3+ mild, or no cheap
// anchor + 3+ premium signals. Only "low" earns Budget Vegan.
const EXPENSIVE_STRONG = ["pistachio", "cashew", "almond butter", "almond flour", "saffron",
  "chestnut", "wine", "protein powder", "hemp", "chia", "dark chocolate", "pine nut",
  "truffle", "matcha", "pecan"];
const EXPENSIVE_MILD = ["avocado", "wild mushroom", "shiitake", "oyster", "tahini",
  "maple syrup", "gochujang", "tempeh", "seitan", "edamame", "quinoa", "capers", "coconut cream"];
const CHEAP_STAPLES = ["lentil", "chickpea", "black bean", "white bean", "tofu", "peanut",
  "oats", "rice", "pasta", "potato", "cabbage", "carrot", "onion"];
const FAMILIAR_ANCHORS = new Set(["tofu", "lentil", "chickpea", "bean", "split pea", "peanut"]);
const ADVANCED_TECHNIQUES = ["carameliz", "caramelis", "knead", "ferment", "temper",
  "deep fry", "deep-fry", "sous vide", "flamb", "emulsif", "homemade seitan",
  "stretch and fold", "laminat", "candy thermometer", "whip aquafaba", "proof the dough"];
const DESSERT_WORDS = ["brownie", "cookie", "cake", "fudge", "truffle", "bark", "tart",
  "cheesecake", "ice cream", "dessert", "pudding cup", "mousse"];

function categoryFor(title: string, tags: string[]): string {
  const t = title.toLowerCase(), tg = tags.join(" ").toLowerCase();
  if (/brownie|cookie|cake|truffle|bark|fudge|tart\b/.test(t) && !t.includes("chia")) return "snack";
  if (/breakfast|pancake|oats|porridge|waffle|scramble|smoothie|chia pudding|hash|omelette|casserole/.test(t) || tg.includes("breakfast")) return "breakfast";
  if (t.includes("meal prep")) return "meal-prep";
  if (/soup|dahl|curry|stew|chili|taco|bowl|pasta|fettuccine|skillet|pie|lasagna/.test(t)) return "dinner";
  if (/wrap|sandwich|salad|toast|burger/.test(t)) return "lunch";
  if (/bar|bites|snack/.test(t)) return "snack";
  return "dinner";
}


/** A step photo URL the app can actually load, or null. */
export function cleanStepImageUrl(raw: string | null | undefined): string | null {
  const url = (raw ?? "").trim();
  if (!url || /^(data|blob|javascript):/i.test(url)) return null;
  if (url.includes("/__l5e/")) return null; // dead Lovable CDN path (404)
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/api/public/img/")) return url;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  return null;
}

export function convertSiteRecipe(site: SiteRecipe, imageUrl: string,
                                  existingIds: ReadonlySet<string> = new Set(),
                                  resolveImage: (id: string) => string = () => ""): ConvertedRecipe {
  const title = (site.title ?? "").trim();
  const parsed: ParsedIngredient[] = [], flat: string[] = [];
  for (const g of site.ingredients ?? []) {
    if (typeof g === "string") { parsed.push(parseIngredient(g, null)); flat.push(g); }
    else for (const item of g.items ?? []) { parsed.push(parseIngredient(item, g.group ?? null)); flat.push(item); }
  }
  const rawSteps = (site.instructions ?? []).filter(
    (s) => (typeof s === "string" ? s : s.body ?? "").trim());
  const steps = rawSteps.map((s) => (typeof s === "string" ? s : s.body ?? "").trim());
  // Step photos: keep only real, distinct site photos. Dead Lovable asset
  // paths (/__l5e/..., verified 404 after the host move), junk schemes, a
  // repeat of an earlier step photo, and the hero photo itself all become
  // null — cooking mode then shows a clean no-photo panel (hero only on the
  // first/last step) instead of the same picture on every step.
  const seenStepImages = new Set<string>();
  const stepImages = rawSteps.map((s) => {
    if (typeof s === "string") return null;
    const raw = ((s.image_url ?? "").trim())
      || (s.image_id ? resolveImage(s.image_id).trim() : "");
    const url = cleanStepImageUrl(raw);
    if (!url || url === imageUrl || seenStepImages.has(url)) return null;
    seenStepImages.add(url);
    return url;
  });
  const stepTitles = rawSteps.map((s) => (typeof s === "string" ? null : s.title ?? null));
  const nut: Record<string, number> = {};
  for (const r of site.nutrition ?? []) {
    const m = String(r.value).match(/[\d.]+/);
    if (m) nut[r.label.trim().toLowerCase()] = parseFloat(m[0]);
  }
  const total = (site.prep_minutes ?? 0) + (site.cook_minutes ?? 0);
  const serves = (site.servings ?? "").trim().replace(/\s*servings?$/i, "");
  const servesN = parseInt(serves.match(/\d+/)?.[0] ?? "0", 10);
  const tags = site.tags ?? [], tips = site.tips ?? [];
  const tipText = tips.join(" ").toLowerCase(), tagText = tags.join(" ").toLowerCase();
  const hay = `${title.toLowerCase()} ${parsed.map((p) => p.item.toLowerCase()).join(" ")}`;
  const proteins = ANCHORS.filter(([, words]) => words.some((w) => hay.includes(w))).map(([tok]) => tok);
  const category = categoryFor(title, tags);
  const freezer = /freez/.test(tipText + " " + tagText);
  const mealPrep = category === "meal-prep" || /meal prep|make ahead|batch/.test(tipText + " " + tagText);

  const storage: Recipe["storage"] = {}, tipMap: Recipe["tips"] = {};
  for (const tip of tips) {
    const low = tip.toLowerCase();
    if (/freez/.test(low)) storage.freezer ??= tip;
    else if (/reheat|microwave/.test(low)) storage.reheat ??= tip;
    else if (/fridge|refrigerat|store|leftover/.test(low)) storage.fridge ??= tip;
    else if (/swap|substitut|replace|instead/.test(low)) tipMap.substitutions ??= tip;
    else if (/serve|top with|pair/.test(low)) tipMap.serving ??= tip;
    else tipMap.variations ??= tip;
  }

  const itemText = `${title.toLowerCase()} ${parsed.map((p) => p.raw.toLowerCase()).join(" ")}`; // raw catches premium items in notes
  const strong = EXPENSIVE_STRONG.filter((w) => itemText.includes(w));
  const mild = EXPENSIVE_MILD.filter((w) => itemText.includes(w));
  const cheapStaples = CHEAP_STAPLES.filter((w) => itemText.includes(w));
  const cheapAnchor = ANCHORS.some(([tok, , cheap]) => cheap && proteins.includes(tok));
  const budgetLevel: ConvertedRecipe["budgetLevel"] =
    strong.length >= 2 || (strong.length > 0 && mild.length >= 3) ||
    (!cheapAnchor && strong.length + mild.length >= 3) ? "high"
    : cheapAnchor && !strong.length && mild.length <= 1 ? "low" : "medium";
  // Dessert policy (Jan 1): snack only, never dinner modes / High-Protein,
  // no "no protein anchor" warning. Protein threshold is internal only.
  const isDessert = DESSERT_WORDS.some((w) => title.toLowerCase().includes(w) || tagText.includes(w))
    && !title.toLowerCase().includes("chia pudding");
  const finalCategory = isDessert ? "snack" : category;
  const advanced = ADVANCED_TECHNIQUES.filter((w) =>
    `${title} ${steps.join(" ")}`.toLowerCase().includes(w));
  const beginnerBlockers: string[] = [];
  if ((site.difficulty ?? "").toLowerCase() !== "easy") beginnerBlockers.push("not easy");
  if (!(total > 0 && total <= 30)) beginnerBlockers.push(`${total} min > 30`);
  if (steps.length > 6) beginnerBlockers.push(`${steps.length} steps > 6`);
  if (parsed.length > 12) beginnerBlockers.push(`${parsed.length} ingredients > 12`);
  if (!proteins.some((p) => FAMILIAR_ANCHORS.has(p))) beginnerBlockers.push("no familiar anchor");
  if (advanced.length) beginnerBlockers.push(`advanced technique: ${advanced.join(", ")}`);
  if (finalCategory === "snack") beginnerBlockers.push("snack category");
  const modes: PrepMode[] = [];
  if (!isDessert) {
    if (budgetLevel === "low") modes.push("Budget Vegan");
    if ((nut["protein"] ?? 0) >= 20) modes.push("High-Protein Vegan");
    if (!beginnerBlockers.length) modes.push("Beginner/Veganuary");
    if (servesN >= 4 && ["dinner", "lunch", "meal-prep"].includes(finalCategory)) modes.push("Family Vegan");
  }

  const why: string[] = [];
  if (proteins[0]) why.push(`Built around ${proteins[0]}`);
  if (total) why.push(`Ready in ${total} minutes`);
  if (mealPrep) why.push("Meal-prep friendly — make it ahead");
  if (freezer) why.push("Freezer friendly for busy weeks");
  if (!isDessert && servesN >= 4 && ["dinner", "lunch", "meal-prep"].includes(finalCategory))
    why.push("Feeds the family, 100% plant-based");

  const grocery = new Map<string, ConvertedRecipe["groceryItems"][number]>();
  for (const p of parsed) {
    const key = p.item.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/s$/, "");
    if (!key || ["water", "warm water", "cold water", "ice"].includes(key)) continue;
    const g = grocery.get(key) ?? { item: p.item, aisle: p.aisle, quantities: [], optional: p.optional };
    g.quantities.push([p.amount, p.unit].filter(Boolean).join(" ") || "as needed");
    g.optional = g.optional && p.optional;
    grocery.set(key, g);
  }

  const holds: string[] = [], warnings: string[] = [];
  if (!title) holds.push("missing title");
  if (!(site.description ?? "").trim()) holds.push("missing description");
  if (!site.hero_image_id || !imageUrl) holds.push("missing hero photo");
  if (parsed.length < 3) holds.push(`only ${parsed.length} ingredients`);
  if (steps.length < 2) holds.push(`only ${steps.length} steps`);
  if (!serves) holds.push("missing servings");
  if (!total) holds.push("missing prep/cook time");
  const missingNut = ["calories", "protein", "carbs", "fat", "fiber"].filter((k) => !(k in nut));
  if (missingNut.length) holds.push(`missing nutrition: ${missingNut.join(", ")}`);
  if (existingIds.has(site.slug)) holds.push("slug already in app library");
  const noQty = parsed.filter((p) => !p.amount && !p.optional);
  if (noQty.length) warnings.push(`${noQty.length} ingredient(s) without amount`);
  if (!proteins.length && !isDessert) warnings.push("no protein anchor detected");
  if (!modes.length && !isDessert) warnings.push("no mode matched");

  const recipe: Recipe = {
    id: site.slug, num: 0, title, category: finalCategory,
    description: (site.description ?? "").trim(),
    nutrition: { calories: Math.round(nut["calories"] ?? 0), protein: Math.round(nut["protein"] ?? 0),
                 carbs: Math.round(nut["carbs"] ?? 0), fat: Math.round(nut["fat"] ?? 0),
                 fiber: Math.round(nut["fiber"] ?? 0) },
    prep: `${site.prep_minutes ?? 0} min`, cook: `${site.cook_minutes ?? 0} min`,
    totalMinutes: total, serves, level: (site.difficulty ?? "easy").replace(/^./, (c) => c.toUpperCase()),
    mealPrep, freezer, proteins, why, ingredients: flat, steps, stepImages, stepTitles, storage, tips: tipMap,
    cookbookPage: 0, image: imageUrl, cookbook: "site", modes, budgetLevel, tags,
    groceryItems: [...grocery.values()],
  };
  return { recipe, parsedIngredients: parsed, modes, budgetLevel, isDessert, beginnerBlockers,
           budgetSignals: { cheapAnchor, cheapStaples, expensiveStrong: strong,
                            expensiveMild: mild, estimated: true },
           proteinAnchor: proteins[0] ?? null, groceryItems: [...grocery.values()],
           quality: { verdict: holds.length ? "hold" : "pass", holds, warnings } };
}
