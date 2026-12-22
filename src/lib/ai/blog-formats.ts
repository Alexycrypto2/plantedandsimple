/**
 * PlantedAndSimple blog writer types. Browser-safe: used by Blog Studio,
 * the Write-with-AI modal and the writer prompt, so every route teaches
 * the AI the same standard (Alexy, Dec 22 2026).
 *
 * Eight primary types readers actually search for, plus three legacy
 * formats kept so old briefs/drafts still resolve.
 */
export type BlogFormatId =
  | "roundup" | "meal_prep" | "beginner_guide" | "problem_guide"
  | "ingredient_guide" | "seasonal" | "how_to" | "product_tool"
  | "hero_recipe" | "nutrition_guide" | "holiday_menu";

export type BlogFormat = {
  id: BlogFormatId;
  label: string;
  /** One plain line shown in the admin type picker. */
  description: string;
  /** What the reader typed/searched and what they must leave able to do. */
  intent: string;
  /** True for the eight primary types shown first in the picker. */
  primary: boolean;
  /** Section photos allowed on top of hero / recipe / Pinterest shots. */
  sectionPhotos: number;
  includeRecipe: boolean;
  structure: string;
  photos: string;
};

/** Shared rules every type must pass before the draft is returned. */
export const WRITER_QUALITY_CHECKLIST = [
  "Title promise kept exactly: if the title says 12, there are exactly 12 numbered items, no merged or extra items.",
  "Intro hook in the first 2 sentences: the reader's real problem and what this post fixes. No definitions, no throat-clearing.",
  "Every section adds something new: a time, a swap, a storage rule, a mistake to avoid, or a decision made easier. Cut any section that only restates the intro.",
  "Plain American English a tired person can scan on a phone: short paragraphs, bold lead-ins, lists where a list is clearer.",
  "Sounds like a real home cook, not a brochure: specific, honest about trade-offs, no hype words, no banned phrases.",
  "Nothing invented: no fake testing, no personal stories, no studies, statistics, prices, brands or reader quotes that were not supplied.",
  "No protein gram claims in headings, prose, captions or Pin copy. Say high-protein only where the dish honestly earns it.",
  "Exact recipes only: link a dish only when it exists in SITE RECIPES with that exact slug; otherwise create it in new_recipes or leave the link out. Never substitute a similar dish.",
  "Useful extras where they fit: substitutions (gluten-free, nut-free, soy-free), storage and reheating, timing, make-ahead.",
  "FAQ answers real follow-up questions in 2-4 sentences each, not repeats of the body.",
  "SEO title 60 characters or less with the lead keyword first; meta 155 or less; keyword in intro and one heading, never stuffed.",
  "Self-check before output: reread as the reader. If a sentence could sit unchanged in any other vegan blog, rewrite it with a specific detail or delete it.",
] as const;

/** Image direction shared by every type (Dec 17 realism bar). */
export const IMAGE_STANDARD =
  "Ultra-realistic imperfect home smartphone photo: plain counter, window daylight, matte natural texture, uneven portions, a crumb or drip is fine, plain plate/bowl/container, muted true color. No gloss, no props, no linen, no fake steam, no styled background, no text, logo, packaging, labels or faces, and never food that looks non-vegan. Blog hero is a 2:3 vertical frame (numbered posts: multi-dish collage of the actual dishes with room for a count/keyword panel). Each numbered item photo is 4:5 and shows that exact finished dish. Pinterest image is 9:16 with clean space for the headline.";

const F = (f: BlogFormat) => f;

export const BLOG_FORMATS: Record<BlogFormatId, BlogFormat> = {
  roundup: F({
    id: "roundup", label: "Recipe roundup", primary: true, sectionPhotos: 15, includeRecipe: false,
    description: "Numbered list of dishes, e.g. 15 Vegan Dinner Recipes.",
    intent: "Reader searched a broad keyword plus a count. They want to scan, save favorites, and click the dish that fits tonight.",
    structure: `1. Intro (2 short paragraphs): name the real problem (busy nights, bored of the same dinner), promise the exact count, say how the list is organized.
2. One numbered section per item, count matching the title exactly. Heading = number + exact dish name. Photo directly under the heading. Then 3-5 sentences: why it earns its place, total time, what makes it filling, one swap or storage note. End with the exact recipe link line.
3. Vary protein source and method across the list (tofu, lentils, chickpeas, tempeh, beans; skillet, soup, bake, no-cook). No two items that are the same dish renamed.
4. Short closing: how to pick 3 for this week, plus one make-ahead tip.`,
    photos: "one 4:5 finished-dish photo per numbered item, each visibly different in color, bowl and angle; 2:3 hero collage of dishes from the list",
  }),
  meal_prep: F({
    id: "meal_prep", label: "Meal plan / meal prep", primary: true, sectionPhotos: 8, includeRecipe: false,
    description: "A week or a few days planned out, with grocery list and prep order.",
    intent: "Reader wants the thinking done: what to buy, what to cook first, what keeps, and what lunch looks like on day 3.",
    structure: `1. Intro: exactly what the plan covers (days, meals per day, servings), total hands-on prep time, and who it suits. Say what it does not cover.
2. Grocery list grouped by store section (produce, protein, pantry, fridge), with amounts. Flag anything optional.
3. Timed prep order (0:00 grains on, 0:10 vegetables roasting) so nothing waits on the cook.
4. One section per day or per container: what goes in, sauce kept separate where it matters, exact recipe links.
5. Storage, food safety and reheating with honest day limits; what to freeze, what to eat first.
6. Swap table: one protein swap, one grain swap, one sauce swap so the week does not taste the same.`,
    photos: "plain glass containers portioned on a home counter, one open container close-up, a sauce jar; no styled flat-lay",
  }),
  beginner_guide: F({
    id: "beginner_guide", label: "Beginner guide", primary: true, sectionPhotos: 6, includeRecipe: false,
    description: "Veganuary, first week, how to start without feeling lost.",
    intent: "Reader is new or restarting and a little nervous. They need a calm first step, simple food, and permission to keep it easy.",
    structure: `1. Intro: speak to the worry directly (protein, cost, family meals, what to eat tonight) and promise a simple start, not perfection.
2. The few rules that actually matter first (eat enough, one protein at each meal, keep two easy sauces ready). No lecture, no guilt.
3. A realistic first 3 days or first week using exact site recipes, with grocery basics.
4. Beginner mistakes that make people quit (underseasoning, only salads, no snacks) and the easy fix for each.
5. Pantry starter list: 10 items max, each with what it is for.
6. What to do in week two, plus links to the free guide and 2-3 exact starter recipes.`,
    photos: "simple real plates a beginner would actually make, a small pantry shelf, one grocery bag on a counter",
  }),
  problem_guide: F({
    id: "problem_guide", label: "Problem guide", primary: true, sectionPhotos: 6, includeRecipe: false,
    description: "One clear problem solved: cheap meals, 15-minute dinners, protein without powder.",
    intent: "Reader typed their problem into search. Answer it fast, prove it with dishes, and do not wander into general advice.",
    structure: `1. Direct answer in the first paragraph: yes it is possible, here is the simple way, here is the catch if there is one.
2. Why the problem happens, in plain words, 3 causes max.
3. The fix as numbered steps or rules the reader can follow today, each with a concrete example (amounts, times, cost-saving swaps without invented prices).
4. Proof section: exact site recipes that solve it, one short section each with time and why it works.
5. Mistakes that bring the problem back.
6. One-week starter plan or checklist the reader can screenshot.`,
    photos: "the exact dishes that prove the fix, one in-progress shot showing the technique or shortcut",
  }),
  ingredient_guide: F({
    id: "ingredient_guide", label: "Ingredient guide", primary: true, sectionPhotos: 12, includeRecipe: false,
    description: "One ingredient, many ways: tofu, lentils, chickpeas, tempeh.",
    intent: "Reader has the ingredient at home or wants to use it more. They want variety so it never tastes the same twice.",
    structure: `1. Intro: what this ingredient does well, the one mistake that makes people dislike it, and how this list fixes that.
2. Quick buying and storage basics: types, which type for which job, how long it keeps, how to store leftovers.
3. Numbered recipe sections (count matches title if numbered), grouped by method or meal if the list is long. Each: exact dish, time, flavor direction, one swap.
4. Flavor map: 4-5 sauce/seasoning directions that change the ingredient completely.
5. Troubleshooting: texture, blandness, dryness, with the fix for each.`,
    photos: "the ingredient raw in a plain bowl plus finished dishes that look clearly different from each other",
  }),
  seasonal: F({
    id: "seasonal", label: "Seasonal / holiday", primary: true, sectionPhotos: 12, includeRecipe: false,
    description: "Christmas, Valentine's, soup season, summer salads. Timed 5-7 days before pinning.",
    intent: "Reader is planning for a date. They need dishes that fit the occasion, make-ahead help, and serving confidence.",
    structure: `1. Intro: the occasion, how many people the ideas suit, and what can be made ahead so the day is calm.
2. Numbered dish sections (count matches title), grouped by course if useful: starters, mains, sides, desserts. Each with time, make-ahead note, exact recipe link.
3. Make-ahead timeline: 2 days before, 1 day before, morning of, last hour.
4. Serving plan: what goes together, oven/stovetop order so dishes do not fight for space.
5. Leftovers and storage for the dishes that keep well.`,
    photos: "finished dishes that fit the season without props or decorations taking over; one make-ahead container shot",
  }),
  how_to: F({
    id: "how_to", label: "Substitution / how-to", primary: true, sectionPhotos: 6, includeRecipe: false,
    description: "Egg substitutes, crispy tofu, baking swaps, one technique done right.",
    intent: "Reader is mid-recipe or stuck on one technique. Give the answer first, then the detail, then where to use it.",
    structure: `1. The answer in the first paragraph: the best option, the ratio or exact steps, and when it does not work.
2. Options compared in a short list or table: what each swap/technique is best for, amounts, texture result, limits. Honest trade-offs, no winner for everything.
3. Step by step with timings and visual cues (what it should look, sound or feel like).
4. Mistakes that ruin it, as a list with the fix beside each.
5. Use it in these exact site recipes: 3-5 links with one line each on why it fits.
6. Storage of the substitute or prepped ingredient, with day limits.`,
    photos: "close-ups of the technique at each stage and the finished result; hands only if natural, no faces",
  }),
  product_tool: F({
    id: "product_tool", label: "Product / tool roundup (later)", primary: true, sectionPhotos: 6, includeRecipe: false,
    description: "Meal prep containers, pantry staples, kitchen tools. Use only with real products and honest links.",
    intent: "Reader wants to buy once and buy right. They need honest pros, cons, and who should skip each item.",
    structure: `1. Intro: what problem the right tool solves and the one feature that matters most. State clearly if links earn a commission.
2. Quick picks list first: best overall, best budget, best for small kitchens, with one line each. Only name real products supplied in the brief; never invent products, prices, ratings or reviews.
3. One section per item: what it is good at, what is annoying about it, size/capacity, who it suits, who should skip it.
4. How to choose: 3-4 checks before buying (size, material, cleaning, storage space).
5. Care and storage so the tool lasts.
If no real products were supplied, write the choosing guide only and say picks will be added after testing. Never fake a review.`,
    photos: "the tool in a real home kitchen in use, plain background, no packaging text or brand logos in focus",
  }),
  hero_recipe: F({
    id: "hero_recipe", label: "Hero recipe", primary: false, sectionPhotos: 3, includeRecipe: true,
    description: "One dish, full story and recipe card.",
    intent: "Reader wants this exact dish and wants to trust it will work.",
    structure: `1. Two-sentence hook: texture, flavor, total time; say the full recipe card is below.
2. Why this works: 3 short bullets naming the actual technique.
3. Ingredients and swaps: what each key ingredient does, gluten-free / nut-free / soy-free swaps.
4. Method stages with visual cues.
5. Storage, reheating, serving ideas.`,
    photos: "the cooking stages the method describes plus a close-up of the finished dish",
  }),
  nutrition_guide: F({
    id: "nutrition_guide", label: "Nutrition guide", primary: false, sectionPhotos: 4, includeRecipe: false,
    description: "Protein, iron, B12 explained in plain words. No medical claims.",
    intent: "Reader wants a straight answer without fear or hype.",
    structure: `1. Direct answer in the first paragraph.
2. Whole-food sources with approximate amounts per normal serving, written as approximate; never invent studies or statistics.
3. A realistic sample day using exact site recipes.
4. Pantry checklist.
5. Honest limits: when to talk to a dietitian. No medical claims, no diagnosis, no supplement promises.`,
    photos: "a plain ingredient lineup and real plated meals",
  }),
  holiday_menu: F({
    id: "holiday_menu", label: "Holiday menu & timeline", primary: false, sectionPhotos: 8, includeRecipe: false,
    description: "Full menu with make-ahead timeline.",
    intent: "Reader is hosting and needs the whole plan in order.",
    structure: `1. Menu at a glance with servings.
2. One section per course: why it belongs, what can be made ahead, exact recipe link.
3. Make-ahead timeline as an ordered list.
4. Oven and stovetop plan.
5. Leftovers and storage.
Cover every part the title names.`,
    photos: "individual dishes from the menu and one make-ahead prep shot; no styled table scene",
  }),
};

export const BLOG_FORMAT_LIST = Object.values(BLOG_FORMATS);
/** The eight primary types, in picker order. */
export const BLOG_TYPE_LIST = BLOG_FORMAT_LIST.filter((f) => f.primary);

/** Picks the type a title most likely needs. Order matters: specific signals first. */
export function detectBlogFormat(title: string): BlogFormatId {
  const t = ` ${title.toLowerCase()} `;
  if (/\b(containers?|kitchen (tools|essentials|gadgets)|pantry staples|must[- ]have|best .* (for meal prep|containers|blender|air fryer)|meal prep (tools|essentials|containers))\b/.test(t)) return "product_tool";
  if (/\b(substitutes?|substitution|swaps?|replace|replacer|egg[- ]free baking|instead of)\b/.test(t)) return "how_to";
  if (/\b(beginners?|veganuary|new (to )?vegan|going vegan|start(ing)? (a )?(vegan|plant)|first week|transition)\b/.test(t)) return "beginner_guide";
  if (/\b(menu|timeline|make[- ]ahead plan|dinner party|entertaining|game plan)\b/.test(t) && !/^\s*\d+\s/.test(t)) return "holiday_menu";
  if (/\b(christmas|thanksgiving|valentine|easter|halloween|holiday|christmas eve|new year)\b/.test(t)) return "seasonal";
  if (/\b(meal[- ]?prep|meal plan|batch[- ]?cook|sunday prep|weekly (plan|menu)|prep for the week|lunch(es)? for the week|what i eat in a day|7[- ]day|seven[- ]day)\b/.test(t)) return "meal_prep";
  if (/\b(without (protein )?powder|enough protein|cheap|budget|under \$|15[- ]minute|10[- ]minute|no time|picky|weight loss|high[- ]protein on a budget|protein without)\b/.test(t)) return "problem_guide";
  if (/\b(tofu|tempeh|lentils?|chickpeas?|black beans?|white beans?|edamame|seitan|quinoa|oats|mushrooms?|cauliflower|sweet potato|peanut butter)\b[^.]*\b(recipes|ideas|ways|dinners|meals)\b/.test(t) && !/\b(dinner|breakfast|lunch|soup|dessert) recipes\b/.test(t.replace(/\b(tofu|tempeh|lentil|chickpea|bean|edamame|seitan|quinoa|oat|mushroom|cauliflower) (dinner|breakfast|lunch|soup|dessert) recipes\b/g, ""))) return "ingredient_guide";
  if (/^\s*\d+\s|\b(best|top|roundup|collection|ideas)\b/.test(t)) return "roundup";
  if (/\b(how to|how do|guide to (cook|press|make)|technique|mistakes|tips for|crispy tofu|press(ing)? tofu)\b/.test(t)) return "how_to";
  if (/\b(enough protein|protein on a|plant-based diet|vegan diet|supplements|nutrients?|nutrition|b12|iron|calcium)\b/.test(t)) return "nutrition_guide";
  if (/\b(chili|soup|stew|curry|skillet|bowl|bowls|tacos|noodles|pasta|salad|loaf|burger|seeds|dahl|dal|stir[- ]?fry|bake|traybake|scramble|wrap|sandwich|pancakes|oats|smoothie|cookies|cake|bars)\b/.test(t)) return "hero_recipe";
  if (/\b(protein|nutrition|nutrients|budget|grocery|shopping|healthy|vs\.?|is .* healthy)\b/.test(t)) return "problem_guide";
  return "roundup";
}

/** AI-sounding words and phrases the writer must never use. */
export const BANNED_PHRASES = [
  "delve", "elevate", "unlock", "game-changer", "game changer", "embark", "testament to", "tapestry", "beacon",
  "nestled", "look no further", "whether you're", "in today's", "fast-paced", "bursting with flavor", "burst of flavour",
  "tantalizing", "tantalising", "bustling", "robust", "moreover", "furthermore", "in conclusion", "dive into",
  "in the world of", "when it comes to", "culinary journey", "symphony of", "mouthwatering", "take it to the next level",
  "a feast for the senses", "guilt-free", "superfood", "revolutionize", "seamlessly", "navigate",
];

export function findBannedPhrases(text: string): string[] {
  const low = text.toLowerCase();
  return BANNED_PHRASES.filter((p) => low.includes(p));
}

/** The number of items a title promises ("12 Easy Ideas" -> 12), or null. */
export function titleItemCount(title: string): number | null {
  const m = title.match(/(?:^|[\s:(—-])(\d{1,2})\s+(?:[a-z-]+\s+){0,8}?(ideas|recipes|dishes|dinners|sides|meals|ways|snacks|lunches|breakfasts|desserts|bowls|soups|salads|tips|swaps|foods)\b/i);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 3 && n <= 40 ? n : null;
}

const SWAPS: Record<string, string> = {
  delve: "dig", elevate: "lift", unlock: "get", "game-changer": "big help", "game changer": "big help",
  embark: "start", nestled: "tucked", "look no further": "start here", tantalizing: "inviting",
  tantalising: "inviting", bustling: "busy", robust: "hearty", moreover: "also", furthermore: "also",
  "in conclusion": "to wrap up", "dive into": "get into", mouthwatering: "craveable", "guilt-free": "light",
  superfood: "nutrient-dense food", seamlessly: "smoothly", "bursting with flavor": "full of flavor",
  "burst of flavour": "hit of flavour", "culinary journey": "cooking", "take it to the next level": "make it better",
};

/** Swaps AI-cliche words for plain ones, keeping capitalisation of the first letter. */
export function sanitizeBanned(text: string): string {
  let out = text;
  for (const [bad, good] of Object.entries(SWAPS)) {
    out = out.replace(new RegExp(`\\b${bad.replace(/[-]/g, "[- ]")}(s|d|ing)?\\b`, "gi"), (w) => {
      const r = good;
      return w[0] === w[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r;
    });
  }
  return out;
}
