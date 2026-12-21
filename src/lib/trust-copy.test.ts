import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const files = [
  "src/routes/about.tsx",
  "src/routes/index.tsx",
  "src/routes/recipes.index.tsx",
  "src/routes/shop.index.tsx",
  "src/routes/shop.$slug.tsx",
  "src/routes/prep.tsx",
  "src/routes/planning-kit.tsx",
  "src/routes/thank-you.tsx",
  "src/components/site/ContentEndFunnel.tsx",
  "src/components/site/ProductFamily.tsx",
  "src/lib/content/product-bridge.ts",
];

describe("public trust copy", () => {
  it("does not claim personal testing/photography or limited launch discounts", () => {
    const copy = files.map((file) => readFileSync(file, "utf8")).join("\n");
    expect(copy).not.toMatch(/photographed and tested|cooked, photographed|30 tested|Thirty tested|Limited Launch|Launch price|Launch offer|Save (?:50|67)%/i);
  });

  it("discloses AI assistance and estimated nutrition", () => {
    expect(readFileSync("src/routes/about.tsx", "utf8")).toMatch(/AI assistance/);
    expect(readFileSync("src/routes/recipes.$slug.tsx", "utf8")).toMatch(/Estimated nutrition per serving/);
    expect(readFileSync("src/components/SiteLayout.tsx", "utf8")).toMatch(/AI-assisted or illustrative/);
  });

  it("aligns legal pages across products and processors", () => {
    const privacy = readFileSync("src/routes/privacy.tsx", "utf8");
    for (const name of ["Cloudflare", "Supabase", "Brevo", "Google Analytics", "Pinterest Tag", "Paddle"]) {
      expect(privacy).toContain(name);
    }
    expect(readFileSync("src/routes/refund.tsx", "utf8")).toMatch(/meal-prep system, weekly planning kit, bundles/);
    expect(readFileSync("src/routes/terms.tsx", "utf8")).toMatch(/Meal Prep &amp; Kitchen System/);
  });
});
