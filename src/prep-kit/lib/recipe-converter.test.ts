import { describe, expect, it } from "vitest";
import { cleanStepImageUrl, convertSiteRecipe, type SiteRecipe } from "./recipe-converter";

const base: SiteRecipe = {
  slug: "test-recipe", title: "Test Recipe", description: "A test.",
  ingredients: [{ group: null, items: ["200 g tofu", "1 onion", "2 tbsp oil"] }],
  nutrition: [
    { label: "Calories", value: "400" }, { label: "Protein", value: "20g" },
    { label: "Carbs", value: "30g" }, { label: "Fat", value: "10g" },
    { label: "Fiber", value: "5g" },
  ],
  prep_minutes: 5, cook_minutes: 10, servings: "2", difficulty: "easy",
  tags: ["dinner"], hero_image_id: "hero-1",
};
const HERO = "/api/public/img/media/hero.jpg";
const step = (body: string, image_url?: string) => ({ title: body, body, image_url });

describe("cleanStepImageUrl", () => {
  it("keeps real site and https photos", () => {
    expect(cleanStepImageUrl("/api/public/img/media/a.jpg")).toBe("/api/public/img/media/a.jpg");
    expect(cleanStepImageUrl("https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
  });
  it("rejects dead Lovable paths and junk", () => {
    expect(cleanStepImageUrl("/__l5e/assets-v1/abc/step-1.jpg")).toBeNull();
    expect(cleanStepImageUrl("data:image/png;base64,xx")).toBeNull();
    expect(cleanStepImageUrl("")).toBeNull();
    expect(cleanStepImageUrl(null)).toBeNull();
    expect(cleanStepImageUrl("not a url")).toBeNull();
  });
});

describe("convertSiteRecipe step images", () => {
  it("keeps distinct step photos in order", () => {
    const { recipe } = convertSiteRecipe({ ...base, instructions: [
      step("One", "/api/public/img/media/1.jpg"),
      step("Two", "/api/public/img/media/2.jpg"),
    ] }, HERO);
    expect(recipe.stepImages).toEqual(["/api/public/img/media/1.jpg", "/api/public/img/media/2.jpg"]);
  });
  it("nulls repeats, the hero itself, dead paths and missing photos", () => {
    const { recipe } = convertSiteRecipe({ ...base, instructions: [
      step("One", "/api/public/img/media/1.jpg"),
      step("Two", "/api/public/img/media/1.jpg"),
      step("Three", HERO),
      step("Four", "/__l5e/assets-v1/abc/step-4.jpg"),
      step("Five"),
    ] }, HERO);
    expect(recipe.stepImages).toEqual(["/api/public/img/media/1.jpg", null, null, null, null]);
    expect(recipe.steps).toHaveLength(5);
  });
});
