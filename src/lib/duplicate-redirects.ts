/** Duplicate recipe consolidation (Alexy approved Dec 22, 2026). */
export const DUPLICATE_RECIPE_REDIRECTS: Record<string, string> = {
  "creamy-garlic-white-bean-and-spinach-skillet": "creamy-garlic-white-bean-spinach-skillet",
};

export function duplicateRecipeRedirect(pathname: string): string | null {
  const m = /^\/recipes\/([^/]+)\/?$/.exec(pathname);
  if (!m) return null;
  const target = DUPLICATE_RECIPE_REDIRECTS[decodeURIComponent(m[1])];
  return target ? `/recipes/${target}` : null;
}

export function isDuplicateRecipeSlug(slug: string): boolean {
  return slug in DUPLICATE_RECIPE_REDIRECTS;
}
