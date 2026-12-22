import { sanitizeBlogHtml } from "./content-sanitize";
import { cfImageHtml } from "@/lib/cf-image";

/** Reader-facing cleanup of saved blog HTML (does not change stored content). */
export function cleanBlogHtml(html: string): string {
  let out = sanitizeBlogHtml(html ?? "");
  // Free guide links must go through the signup page, never straight to the download.
  out = out.replace(/href=(["'])(?:https?:\/\/(?:www\.)?plantedandsimple\.com)?\/free-cookbook\/?\1/gi, 'href=$1/free$1');
  // Duplicate recipe consolidation: stored blog links point at the kept slug.
  out = out.replace(/(\/recipes\/)creamy-garlic-white-bean-and-spinach-skillet\b/gi, "$1creamy-garlic-white-bean-spinach-skillet");
  // Drop in-article promo boxes: the page already shows one mid-article card and one end card.
  out = out.replace(/<aside\b[^>]*class=(["'])[^"']*\barticle-(?:cta|product)\b[^"']*\1[^>]*>[\s\S]*?<\/aside>/gi, "");
  return cfImageHtml(layoutRecipeItems(out));
}

function addClass(tag: string, cls: string): string {
  if (new RegExp(`\\bclass=(["'])[^"']*\\b${cls}\\b`).test(tag)) return tag;
  if (/\bclass=(["'])/i.test(tag)) return tag.replace(/\bclass=(["'])/i, `class=$1${cls} `);
  return tag.replace(/^(<\w+)/, `$1 class="${cls}"`);
}

/**
 * Roundup layout (Alexy, Dec 22): each recipe item reads name -> photo ->
 * text -> recipe-link box. Stored HTML is heading -> text -> link -> photo,
 * so reorder at render time only; stored content is never rewritten.
 * An item is a heading segment (to the next heading) that carries a
 * "Get the full ... recipe" link or a numbered "1. Name" heading.
 */
export function layoutRecipeItems(html: string): string {
  // Tag the recipe links so CSS can render them as a full-width box.
  let out = (html ?? "").replace(
    /<a\b[^>]*>(\s*(?:<[^>]+>\s*)*Get the full[\s\S]*?recipe\s*(?:→|->|&rarr;)?\s*(?:<\/[^>]+>\s*)*)<\/a>/gi,
    (all, inner: string) => `${addClass(all.slice(0, all.indexOf(">") + 1), "recipe-link-box")}${inner}</a>`,
  );

  const headingRe = /<h([23])\b[^>]*>[\s\S]*?<\/h\1>/gi;
  const headings = [...out.matchAll(headingRe)].filter(
    (m) => m[0].replace(/<[^>]+>/g, "").trim().length > 0,
  );
  if (!headings.length) return out;

  let result = out.slice(0, headings[0].index);
  for (let i = 0; i < headings.length; i++) {
    const start = headings[i].index;
    const end = i + 1 < headings.length ? headings[i + 1].index : out.length;
    let segment = out.slice(start, end);
    const heading = headings[i][0];
    const headingText = heading.replace(/<[^>]+>/g, "").trim();
    const isItem = segment.includes("recipe-link-box") || /^\d+[.)]\s+\S/.test(headingText);
    if (isItem) {
      const openTag = heading.slice(0, heading.indexOf(">") + 1);
      const tagged = addClass(openTag, "recipe-item-heading") + heading.slice(openTag.length);
      let rest = segment.slice(heading.length);
      // Move the item's first photo directly under its name.
      const fig = /<figure\b[^>]*>[\s\S]*?<\/figure>|<img\b[^>]*>/i.exec(rest);
      if (fig && rest.slice(0, fig.index).trim().length > 0) {
        rest = rest.slice(0, fig.index) + rest.slice(fig.index + fig[0].length);
        segment = `${tagged}\n${fig[0]}\n${rest.replace(/^\s+/, "")}`;
      } else {
        segment = tagged + rest;
      }
    }
    result += segment;
  }
  return result;
}

/** List every <img> in the HTML in order. */
export function listImages(html: string): { src: string; alt: string; heading: string }[] {
  const res: { src: string; alt: string; heading: string }[] = [];
  const re = /<img\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html ?? ""))) {
    const src = /\bsrc=(["'])(.*?)\1/i.exec(m[0])?.[2] ?? "";
    const alt = /\balt=(["'])(.*?)\1/i.exec(m[0])?.[2] ?? "";
    const before = (html ?? "").slice(0, m.index);
    const hs = [...before.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)];
    const heading = hs.length ? hs[hs.length - 1][1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/^\s*\d+[.)]\s*/, "").trim() : "";
    res.push({ src, alt, heading });
  }
  return res;
}

/** Photo brief for one article photo: the dish in that section, never the whole article title. */
export function photoBrief(ph: { alt: string; heading: string }, articleTitle: string): string {
  const subject = (ph.heading && !/what you.ll learn|in this article|faq|timeline|table of contents/i.test(ph.heading) ? ph.heading : "") || ph.alt || articleTitle;
  return `${subject} — one single plated vegan dish as the hero, close-up, natural window light, editorial food photography, no text, no labels, no menu cards, no logos, no watermark`;
}

/** Replace the src of the n-th image, or remove its figure/img when src is null. */
export function setImage(html: string, index: number, src: string | null): string {
  let i = -1;
  if (src === null) {
    return html.replace(/<figure\b[^>]*>\s*<img\b[^>]*>[\s\S]*?<\/figure>|<img\b[^>]*>/gi, (block) => {
      i++;
      return i === index ? "" : block;
    });
  }
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    i++;
    if (i !== index) return tag;
    return /\bsrc=(["']).*?\1/i.test(tag) ? tag.replace(/\bsrc=(["']).*?\1/i, `src="${src}"`) : tag.replace(/<img/i, `<img src="${src}"`);
  });
}

/** Set the alt text of the n-th image and keep its figure caption in sync. */
export function setImageAlt(html: string, index: number, alt: string): string {
  const escAttr = alt.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const escText = alt.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let i = -1;
  return (html ?? "").replace(
    /(<img\b[^>]*>)(\s*<figcaption\b[^>]*>[\s\S]*?<\/figcaption>)?/gi,
    (all, img: string, caption: string | undefined) => {
      i++;
      if (i !== index) return all;
      const nextImg = /\balt=(["']).*?\1/i.test(img)
        ? img.replace(/\balt=(["']).*?\1/i, `alt="${escAttr}"`)
        : img.replace(/<img/i, `<img alt="${escAttr}"`);
      const nextCaption = caption
        ? caption.replace(/(<figcaption\b[^>]*>)[\s\S]*?(<\/figcaption>)/i, `$1${escText}$2`)
        : "";
      return nextImg + nextCaption;
    },
  );
}
