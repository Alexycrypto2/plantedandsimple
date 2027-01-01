import type { Recipe } from "@/prep-kit/data/types";
import { RECIPES as BUILTIN_RECIPES } from "@/prep-kit/data/recipes";
import { convertSiteRecipe, type SiteRecipe } from "@/prep-kit/lib/recipe-converter";

// Runtime library: built-in cookbook (30, in code) + admin-managed
// prep_cookbooks/prep_recipes + every published site recipe run through the
// converter. Site sync is read-time, so a newly published or updated site
// recipe reaches the app automatically on the next library load (5-minute
// server cache below); recipes that fail the converter quality gate are held
// and never served. Existing built-in/admin recipes win slug collisions.
const SITE_COLUMNS =
  "slug, title, description, hero_image_id, ingredients, instructions, nutrition, tips, prep_minutes, cook_minutes, servings, difficulty, tags, updated_at";

export interface PrepLibrarySync {
  sitePublished: number;
  sitePass: number;
  siteHold: number;
  holdReasons: Record<string, number>;
}

let cache: { at: number; value: Awaited<ReturnType<typeof loadPrepLibraryFresh>> } | null = null;
const CACHE_MS = 5 * 60_000;

export async function loadPrepLibrary() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  const value = await loadPrepLibraryFresh();
  cache = { at: Date.now(), value };
  return value;
}

async function mediaMap(sb: any, ids: Array<string | null | undefined>) {
  const unique = [...new Set(ids.filter(Boolean) as string[])];
  const map = new Map<string, string>();
  for (let i = 0; i < unique.length; i += 100) {
    const { data } = await sb
      .from("media")
      .select("id, public_url")
      .in("id", unique.slice(i, i + 100));
    for (const m of data ?? []) if (m.public_url) map.set(m.id, m.public_url);
  }
  return map;
}

async function loadSiteRecipes(
  supabaseAdmin: any,
  existingIds: ReadonlySet<string>,
): Promise<{ recipes: Recipe[]; sync: PrepLibrarySync }> {
  const sync: PrepLibrarySync = { sitePublished: 0, sitePass: 0, siteHold: 0, holdReasons: {} };
  const rows: any[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabaseAdmin
      .from("recipes")
      .select(SITE_COLUMNS)
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .range(from, from + 499);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < 500) break;
  }
  sync.sitePublished = rows.length;
  const stepImageIds = rows.flatMap((r) =>
    (Array.isArray(r.instructions) ? r.instructions : [])
      .map((s: any) => (s && typeof s === "object" ? s.image_id : null)));
  const media = await mediaMap(supabaseAdmin, [...rows.map((r) => r.hero_image_id), ...stepImageIds]);
  const recipes: Recipe[] = [];
  for (const row of rows) {
    const imageUrl = row.hero_image_id ? (media.get(row.hero_image_id) ?? "") : "";
    const converted = convertSiteRecipe(row as SiteRecipe, imageUrl, existingIds, (id) => media.get(id) ?? "");
    if (converted.quality.verdict !== "pass") {
      sync.siteHold += 1;
      for (const hold of converted.quality.holds) {
        const key = hold.replace(/:.*$/, "").replace(/\d+/g, "n");
        sync.holdReasons[key] = (sync.holdReasons[key] ?? 0) + 1;
      }
      continue;
    }
    sync.sitePass += 1;
    recipes.push({ ...converted.recipe, num: 1000 + recipes.length, cookbook: "site" });
  }
  return { recipes, sync };
}

async function loadPrepLibraryFresh() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: books } = await supabaseAdmin
    .from("prep_cookbooks").select("id,slug,title,is_builtin,active,cover_url").order("sort").order("created_at");
  const active = (books ?? []).filter((b: any) => b.active);
  const ids = active.filter((b: any) => !b.is_builtin).map((b: any) => b.id);
  let recipes: Recipe[] = [];
  if (ids.length) {
    const { data: rows } = await supabaseAdmin
      .from("prep_recipes").select("slug,data,cookbook_id").in("cookbook_id", ids).eq("active", true).order("created_at");
    const slugOf = new Map(active.map((b: any) => [b.id, b]));
    recipes = (rows ?? []).map((r: any, i: number) => {
      const b = slugOf.get(r.cookbook_id)!;
      const d = r.data as unknown as Recipe;
      return { ...d, id: r.slug, num: 100 + i, cookbook: b.slug, image: d.image || b.cover_url || "" };
    });
  }
  // Site sync must never break the app: on any failure serve the existing
  // library exactly as before and report zero synced recipes.
  let sync: PrepLibrarySync = { sitePublished: 0, sitePass: 0, siteHold: 0, holdReasons: {} };
  try {
    const existingIds = new Set<string>([
      ...BUILTIN_RECIPES.map((r) => r.id),
      ...recipes.map((r) => r.id),
    ]);
    const site = await loadSiteRecipes(supabaseAdmin, existingIds);
    sync = site.sync;
    recipes = [...recipes, ...site.recipes];
  } catch {
    sync = { sitePublished: 0, sitePass: 0, siteHold: 0, holdReasons: { "sync failed": 1 } };
  }
  const builtin = (books ?? []).find((b: any) => b.is_builtin);
  const cookbooks = active.map((b: any) => ({ slug: b.slug, title: b.title, isBuiltin: b.is_builtin }));
  if (sync.sitePass > 0) {
    cookbooks.push({ slug: "site", title: "PlantedAndSimple Recipes", isBuiltin: false });
  }
  return {
    builtinActive: builtin ? builtin.active : true,
    cookbooks,
    recipes,
    sync,
  };
}
