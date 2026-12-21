import { describe, expect, it } from "vitest";
import { creemLinkForSlug } from "./creem-links";

describe("Creem standalone PDF links", () => {
  it("routes cookbook and planning kit to Creem", () => {
    expect(creemLinkForSlug("high-protein-cookbook")).toBe("https://www.creem.io/product/prod_7U7dEQnhcdpUFhYfPnylgg");
    expect(creemLinkForSlug("planning-kit")).toBe("https://www.creem.io/product/prod_7LipmjAa0a0hxnE9DAlMCu");
  });
  it("keeps Meal Prep app off Creem", () => {
    expect(creemLinkForSlug("meal-prep-system")).toBeUndefined();
  });
});
