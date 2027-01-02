// Prep mockup screenshots live as separate cacheable files in public/prep-mockup/
// (SVG wrappers around the exact original WebP bytes, so the GitHub connector's
// text-only push can carry them). Keeping them out of the JS/HTML bundle drops
// ~738KB of base64 from every /prep page load; images are lazy-loaded and
// cached immutably via public/_headers. Export names unchanged for prep.tsx.
export const phoneHome = "/prep-mockup/phone-home.svg";
export const phonePlanner = "/prep-mockup/phone-planner.svg";
export const phoneRecipes = "/prep-mockup/phone-recipes.svg";
export const phoneGrocery = "/prep-mockup/phone-grocery.svg";
export const phonePrepDay = "/prep-mockup/phone-prep-day.svg";
export const phoneProfile = "/prep-mockup/phone-profile.svg";
export const pcHome = "/prep-mockup/pc-home.svg";
export const pcPlanner = "/prep-mockup/pc-planner.svg";
export const pcRecipes = "/prep-mockup/pc-recipes.svg";
export const pcGrocery = "/prep-mockup/pc-grocery.svg";
export const pcPrepDay = "/prep-mockup/pc-prep-day.svg";
export const pcProfile = "/prep-mockup/pc-profile.svg";
