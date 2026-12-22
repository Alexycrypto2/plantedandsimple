import { describe, it, expect } from "vitest";
import { cleanBlogHtml, listImages, setImage, setImageAlt } from "./blog-clean";

describe("blog cleanup", () => {
  it("sends free-cookbook links to /free signup", () => {
    expect(cleanBlogHtml('<a href="/free-cookbook">x</a>')).toBe('<a href="/free">x</a>');
    expect(cleanBlogHtml('<a href="https://plantedandsimple.com/free-cookbook">x</a>')).toBe('<a href="/free">x</a>');
  });
  it("removes in-article promo boxes including empty ones", () => {
    expect(cleanBlogHtml('<p>a</p><aside class="article-cta"><p></p></aside>')).toBe("<p>a</p>");
    expect(cleanBlogHtml('<aside class="article-callout"><p>tip</p></aside>')).toContain("tip");
  });
  it("lays out roundup items name, photo, text, link box", () => {
    const h =
      '<section class="article-section"><h2 id="sprouts">Crispy Brussels Sprouts</h2>' +
      "<p>Roasted sprouts.</p>" +
      '<p><a href="/recipes/sprouts">Get the full Crispy Brussels Sprouts recipe →</a></p>' +
      '<figure class="article-figure"><img src="s.jpg" alt="Sprouts"></figure></section>' +
      '<section class="article-section"><h2 id="faq">Frequently asked questions</h2><p>Answers.</p></section>';
    const out = cleanBlogHtml(h);
    expect(out).toContain('<h2 class="recipe-item-heading" id="sprouts">');
    expect(out.indexOf("recipe-item-heading")).toBeLessThan(out.indexOf("s.jpg"));
    expect(out.indexOf("s.jpg")).toBeLessThan(out.indexOf("Roasted sprouts."));
    expect(out).toContain('<a class="recipe-link-box" href="/recipes/sprouts">Get the full Crispy Brussels Sprouts recipe →</a>');
    expect(out).not.toContain('class="recipe-item-heading" id="faq"');
  });
  it("tags numbered items without a recipe link and leaves photo-first items alone", () => {
    const h =
      "<h3>1. Date Night Pasta</h3><p>Silky.</p><img src=\"p.jpg\" alt=\"Pasta\">" +
      '<h2>2. Bean Soup</h2><figure class="article-figure"><img src="b.jpg" alt="Soup"></figure><p>Cozy.</p>';
    const out = cleanBlogHtml(h);
    expect(out).toContain('<h3 class="recipe-item-heading">1. Date Night Pasta</h3>');
    expect(out.indexOf("p.jpg")).toBeLessThan(out.indexOf("Silky."));
    expect(out).toContain('<h2 class="recipe-item-heading">2. Bean Soup</h2><figure');
  });
  it("swaps and removes the chosen photo only", () => {
    const h = '<img src="a.jpg" alt="A"><figure class="article-figure"><img src="b.jpg" alt="B"><figcaption>B</figcaption></figure>';
    expect(listImages(setImage(h, 1, "c.jpg")).map((x) => x.src)).toEqual(["a.jpg", "c.jpg"]);
    expect(listImages(setImage(h, 1, null)).map((x) => x.src)).toEqual(["a.jpg"]);
  });
  it("edits image alt text and syncs the caption", () => {
    const h = '<figure class="article-figure"><img src="a.jpg" alt="Old" /><figcaption>Old</figcaption></figure><img src="b.jpg">';
    const out = setImageAlt(h, 0, 'New "dish"');
    expect(out).toContain('alt="New &quot;dish&quot;"');
    expect(out).toContain('<figcaption>New "dish"</figcaption>');
    expect(setImageAlt(h, 1, "Bee")).toContain('<img alt="Bee" src="b.jpg">');
  });
});
