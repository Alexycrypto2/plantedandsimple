// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { checkRoundTrip } from "./editor-extensions";

/**
 * Samples mirror the exact HTML shapes the site writer emits
 * (src/lib/ai/studio.server.ts composeBlogHtml, BlogEditor inserts,
 * product-bridge offer cards) plus hand-written Editorial posts.
 * The visual editor must load + resave these without losing words,
 * images, links or the classes the public CSS depends on.
 */

const ROUNDUP = `<div class="article-lead"><p>Fifteen cheap dinners built on <strong>beans and lentils</strong>, with swaps and storage notes.</p></div>
<aside class="article-takeaways"><h2>What you'll learn</h2><ul><li>How to keep dinners cheap</li><li>Which cans to stock</li></ul></aside>
<nav class="article-toc" aria-label="Table of contents"><p class="article-toc-title">In this article</p><ol><li><a href="#pizza-beans">1. Vegan Pizza Beans</a></li><li><a href="#chilli">2. Three-bean chilli</a></li></ol></nav>
<section class="article-section"><h2 id="pizza-beans">1. Vegan Pizza Beans</h2>
<p>All the flavour of pizza night in one pan. <a href="/recipes/vegan-pizza-beans">Get the full Vegan Pizza Beans recipe →</a></p>
<figure class="article-figure"><img src="https://example.com/pizza-beans.jpg" alt="Vegan Pizza Beans" loading="lazy" decoding="async" /><figcaption>Vegan Pizza Beans</figcaption></figure>
<aside class="article-callout"><span>Tip</span><p>Freeze half for a busy night.</p></aside>
<blockquote class="article-quote">Tastes like a Friday night, costs like a Tuesday.</blockquote>
</section>
<p class="bridge"><strong>Free:</strong> Get 12 fast high-protein recipes in our <a href="/free">free cookbook</a>.</p>
<section class="article-section"><h2 id="chilli">2. Three-bean chilli with quinoa</h2>
<p>A big pot that <em>improves overnight</em> and reheats well.</p>
<ul><li>Swap kidney beans for black beans</li><li>Add <u>smoked paprika</u> at the end</li></ul>
<figure class="article-figure"><img src="https://example.com/chilli.jpg" alt="Three-bean chilli" loading="lazy" /></figure>
</section>
<aside class="ps-product-bridge" data-offer="cookbook" style="margin:2rem 0;padding:1.5rem;border-radius:1.25rem;background:#2E5E3B;color:#FAF8F3">
<p style="margin:0;font-size:11px;letter-spacing:.2em;text-transform:uppercase;opacity:.75">Liked this one?</p>
<p style="margin:.4rem 0 .5rem;font-size:1.35rem;font-weight:600">30 High-Protein Plant-Based Meals</p>
<p style="margin:0 0 1rem;opacity:.9">Thirty recipes with estimated nutrition.</p>
<a href="/shop/high-protein-cookbook?utm_source=blog" style="display:inline-block;padding:.7rem 1.4rem;border-radius:999px;background:#FAF8F3;color:#2E5E3B;font-weight:700;text-decoration:none">Get the cookbook →</a>
</aside>
<section class="article-faq"><h2 id="faq">Frequently asked questions</h2><details><summary>Can I freeze bean dinners?</summary><p>Yes, up to three months in a sealed container.</p></details><details><summary>Are canned beans healthy?</summary><p>Yes — rinse them to cut the sodium.</p></details></section>
<section class="article-section"><h2 id="conclusion">Final thoughts</h2><p>Start with the pizza beans this week.</p></section>`;

const RECIPE_CARD = `<div class="article-lead"><p>One pan, big flavour.</p></div>
<section class="article-section"><h2 id="why">Why it works</h2><p>Smoked paprika does the heavy lifting.</p></section>
<section class="recipe-card"><h2 id="recipe">Smoky Bean Skillet</h2>
<figure class="article-figure"><img src="https://example.com/skillet.jpg" alt="Smoky Bean Skillet" loading="lazy" decoding="async" /><figcaption>The finished dish</figcaption></figure>
<div class="recipe-meta"><span><strong>Prep</strong>10 min</span><span><strong>Cook</strong>25 min</span><span><strong>Serves</strong>4</span></div>
<div class="recipe-grid"><div><h3>Ingredients</h3><ul class="recipe-ingredients"><li>2 cans black beans</li><li>1 tsp smoked paprika</li></ul>
<figure class="article-figure"><img src="https://example.com/ingredients.jpg" alt="Smoky Bean Skillet ingredients" loading="lazy" decoding="async" /><figcaption>Everything you need</figcaption></figure>
</div><div><h3>Method</h3><ol class="recipe-steps"><li>Soften the onion.</li><li>Add beans and simmer.</li></ol></div></div>
<h3>Nutrition (per serving)</h3><ul class="recipe-nutrition"><li><span>Calories</span><strong>420</strong></li><li><span>Protein</span><strong>19g</strong></li></ul>
<h3>Cook's notes</h3><ul class="recipe-tips"><li>Leftovers keep 4 days.</li></ul>
</section>`;

const MANUAL = `<p>Intro paragraph with a <a href="https://example.com/source" target="_blank" rel="noopener">source link</a> and H<sub>2</sub>O.</p>
<h2>First heading</h2>
<p>Some text<br>on two lines.</p>
<h3>Sub heading</h3>
<ol><li>Step one</li><li>Step two<ul><li>Nested note</li></ul></li></ol>
<table><thead><tr><th>Item</th><th>Details</th></tr></thead><tbody><tr><td>Tofu</td><td>14g protein</td></tr><tr><td>Lentils</td><td>9g protein</td></tr></tbody></table>
<hr>
<p><img src="https://example.com/standalone.jpg" alt="Standalone photo" loading="lazy" /></p>
<figure class="article-figure"><img src="https://example.com/empty-caption.jpg" alt="Empty caption" loading="lazy" /><figcaption></figcaption></figure>
<p></p>
<p>Last paragraph.</p>`;

describe("editor HTML round-trip (load + save untouched)", () => {
  for (const [name, html] of [
    ["roundup with toc/takeaways/faq/bridge/product card", ROUNDUP],
    ["recipe-card post", RECIPE_CARD],
    ["manual post with table/lists/links", MANUAL],
  ] as const) {
    it(`preserves words, images and links: ${name}`, () => {
      const r = checkRoundTrip(html);
      expect(r.imagesAfter).toBe(r.imagesBefore);
      expect(r.linksAfter).toBe(r.linksBefore);
      expect(r.wordsAfter).toBeGreaterThanOrEqual(r.wordsBefore);
      expect(r.ok).toBe(true);
    });
  }

  it("preserves the classes and structure public CSS needs", () => {
    const out = checkRoundTrip(ROUNDUP).html;
    for (const needle of [
      'class="article-lead"',
      'class="article-takeaways"',
      'class="article-toc"',
      'aria-label="Table of contents"',
      'class="article-toc-title"',
      'class="article-section"',
      'id="pizza-beans"',
      'class="article-figure"',
      "<figcaption>Vegan Pizza Beans</figcaption>",
      'class="article-callout"',
      "<span>Tip</span>",
      'class="article-quote"',
      'class="bridge"',
      'class="ps-product-bridge"',
      'data-offer="cookbook"',
      'class="article-faq"',
      "<details>",
      "<summary>Can I freeze bean dinners?</summary>",
      'href="/recipes/vegan-pizza-beans"',
      'href="/free"',
      'loading="lazy"',
    ]) {
      expect(out, `missing ${needle}`).toContain(needle);
    }
  });

  it("preserves recipe-card structure", () => {
    const out = checkRoundTrip(RECIPE_CARD).html;
    for (const needle of [
      'class="recipe-card"',
      'class="recipe-meta"',
      'class="recipe-grid"',
      'class="recipe-ingredients"',
      'class="recipe-steps"',
      'class="recipe-nutrition"',
      'class="recipe-tips"',
      "<figcaption>The finished dish</figcaption>",
    ]) {
      expect(out, `missing ${needle}`).toContain(needle);
    }
  });

  it("preserves tables, nested lists and link target/rel", () => {
    const out = checkRoundTrip(MANUAL).html;
    expect(out).toContain("<table");
    expect(out).toContain("<th");
    expect(out).toContain("14g protein");
    expect(out).toContain("Nested note");
    expect(out).toContain('href="https://example.com/source"');
    expect(out).toContain('src="https://example.com/standalone.jpg"');
    expect(out).toContain('src="https://example.com/empty-caption.jpg"');
    expect(out).toContain('target="_blank"');
  });

  it("keeps callout label and recipe-meta spans as spans, internal links same-tab", () => {
    const out = checkRoundTrip(
      '<aside class="article-callout"><span>Tip</span><p>Freeze half.</p></aside>' +
        '<div class="recipe-meta"><span><strong>Prep</strong>10 min</span></div>' +
        '<p>Text <span class="x">inline</span> <a href="/free">internal</a></p>',
    ).html;
    expect(out).toContain(
      '<aside class="article-callout"><span>Tip</span><p>Freeze half.</p></aside>',
    );
    expect(out).toContain("<span><strong>Prep</strong>10 min</span>");
    expect(out).toContain('<span class="x">inline</span>');
    expect(out).toContain('<a href="/free">internal</a>');
  });
});
