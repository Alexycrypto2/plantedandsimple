import { Mark, Node, generateHTML, generateJSON, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import Placeholder from "@tiptap/extension-placeholder";

/**
 * TipTap schema for PlantedAndSimple article HTML.
 *
 * Stored blog content is not plain paragraphs: the writer emits
 * section.article-section, div.article-lead, aside.article-takeaways /
 * .article-callout / .ps-product-bridge, nav.article-toc,
 * figure.article-figure + figcaption, blockquote.article-quote,
 * p.bridge, section.recipe-card (nested divs + classed lists),
 * section.article-faq with details/summary, heading ids and inline
 * styles. Every construct below exists so opening a post in the visual
 * editor and saving it untouched cannot silently strip structure,
 * classes, images or links. Proven by editor-roundtrip.test.ts.
 */

const classAttr = {
  class: {
    default: null,
    parseHTML: (el: HTMLElement) => el.getAttribute("class"),
    renderHTML: (attrs: Record<string, unknown>) => (attrs.class ? { class: attrs.class } : {}),
  },
};
const styleAttr = {
  style: {
    default: null,
    parseHTML: (el: HTMLElement) => el.getAttribute("style"),
    renderHTML: (attrs: Record<string, unknown>) => (attrs.style ? { style: attrs.style } : {}),
  },
};
const idAttr = {
  id: {
    default: null,
    parseHTML: (el: HTMLElement) => el.getAttribute("id"),
    renderHTML: (attrs: Record<string, unknown>) => (attrs.id ? { id: attrs.id } : {}),
  },
};

/** Generic block container (section/div/aside/nav/article/…) keeping its class. */
function container(name: string, tag: string, extraAttrs: Record<string, unknown> = {}) {
  return Node.create({
    name,
    group: "block",
    content: "block+",
    defining: true,
    addAttributes() {
      return { ...classAttr, ...idAttr, ...styleAttr, ...extraAttrs };
    },
    parseHTML() {
      return [{ tag }];
    },
    renderHTML({ HTMLAttributes }) {
      return [tag, mergeAttributes(HTMLAttributes), 0];
    },
  });
}

const dataOfferAttr = {
  "data-offer": {
    default: null,
    parseHTML: (el: HTMLElement) => el.getAttribute("data-offer"),
    renderHTML: (attrs: Record<string, unknown>) =>
      attrs["data-offer"] ? { "data-offer": attrs["data-offer"] } : {},
  },
};
const ariaLabelAttr = {
  "aria-label": {
    default: null,
    parseHTML: (el: HTMLElement) => el.getAttribute("aria-label"),
    renderHTML: (attrs: Record<string, unknown>) =>
      attrs["aria-label"] ? { "aria-label": attrs["aria-label"] } : {},
  },
};

/** The "Tip" label inside aside.article-callout: a block-level <span>. */
const CalloutLabel = Node.create({
  name: "calloutLabel",
  group: "block",
  content: "inline*",
  addAttributes() {
    return { ...classAttr, ...styleAttr };
  },
  parseHTML() {
    return [{ tag: "span", context: "articleAside/", priority: 100 }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

/** Block-level <span> (e.g. recipe-meta items: <span><strong>Prep</strong>10 min</span>). */
const ArticleSpanBlock = Node.create({
  name: "articleSpanBlock",
  group: "block",
  content: "inline*",
  addAttributes() {
    return { ...classAttr, ...styleAttr };
  },
  parseHTML() {
    return [
      "articleDiv/",
      "articleSection/",
      "articleNav/",
      "articleArticle/",
      "articleHeader/",
      "articleFooter/",
    ].map((context) => ({ tag: "span", context, priority: 90 }));
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

/** Inline <span> with its class/style (e.g. recipe-nutrition labels). */
const ArticleSpan = Mark.create({
  name: "articleSpan",
  addAttributes() {
    return { ...classAttr, ...styleAttr };
  },
  parseHTML() {
    return [{ tag: "span" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

function simpleMark(name: string, tag: string) {
  return Mark.create({
    name,
    parseHTML() {
      return [{ tag }];
    },
    renderHTML({ HTMLAttributes }) {
      return [tag, mergeAttributes(HTMLAttributes), 0];
    },
  });
}

const ArticleImage = Node.create({
  name: "articleImage",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      title: { default: null },
      loading: { default: null },
      decoding: { default: null },
      width: { default: null },
      height: { default: null },
      ...classAttr,
      ...styleAttr,
    };
  },
  parseHTML() {
    return [{ tag: "img[src]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["img", mergeAttributes(HTMLAttributes)];
  },
});

const Figcaption = Node.create({
  name: "figcaption",
  content: "inline*",
  addAttributes() {
    return { ...classAttr, ...styleAttr };
  },
  parseHTML() {
    return [{ tag: "figcaption" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["figcaption", mergeAttributes(HTMLAttributes), 0];
  },
});

const ArticleFigure = Node.create({
  name: "articleFigure",
  group: "block",
  content: "articleImage figcaption?",
  selectable: true,
  draggable: true,
  addAttributes() {
    return { ...classAttr, ...idAttr, ...styleAttr };
  },
  parseHTML() {
    return [{ tag: "figure" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["figure", mergeAttributes(HTMLAttributes), 0];
  },
});

const Summary = Node.create({
  name: "summary",
  content: "inline*",
  addAttributes() {
    return { ...classAttr, ...styleAttr };
  },
  parseHTML() {
    return [{ tag: "summary" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["summary", mergeAttributes(HTMLAttributes), 0];
  },
});

const Details = Node.create({
  name: "details",
  group: "block",
  content: "summary block+",
  defining: true,
  addAttributes() {
    return {
      ...classAttr,
      ...idAttr,
      ...styleAttr,
      open: {
        default: null,
        parseHTML: (el: HTMLElement) => (el.hasAttribute("open") ? "" : null),
        renderHTML: (attrs: Record<string, unknown>) =>
          attrs.open !== null && attrs.open !== undefined ? { open: "" } : {},
      },
    };
  },
  parseHTML() {
    return [{ tag: "details" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["details", mergeAttributes(HTMLAttributes), 0];
  },
});

/**
 * Extensions shared by the visual editor and the round-trip safety check.
 * StarterKit pieces that would drop Planted classes are replaced below by
 * extended versions carrying class/id/style attributes.
 */
export function articleExtensions() {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: {
        openOnClick: false,
        autolink: false,
        linkOnPaste: false,
        HTMLAttributes: { target: null, rel: null },
      },
    }),
    TableKit.configure({ table: { resizable: false } }),
    Placeholder.configure({ placeholder: "Write the article…" }),
    container("articleSection", "section"),
    container("articleDiv", "div"),
    container("articleAside", "aside", dataOfferAttr),
    container("articleNav", "nav", ariaLabelAttr),
    container("articleArticle", "article"),
    container("articleHeader", "header"),
    container("articleFooter", "footer"),
    CalloutLabel,
    ArticleSpanBlock,
    ArticleSpan,
    simpleMark("superscript", "sup"),
    simpleMark("subscript", "sub"),
    ArticleImage,
    Figcaption,
    ArticleFigure,
    Summary,
    Details,
  ];
}

/** Global class/id/style preservation for the StarterKit block nodes. */
export const preservedGlobalAttributes = [
  {
    types: [
      "paragraph",
      "heading",
      "blockquote",
      "bulletList",
      "orderedList",
      "listItem",
      "codeBlock",
      "horizontalRule",
    ],
    attributes: { ...classAttr, ...idAttr, ...styleAttr },
  },
  {
    types: ["link"],
    attributes: { ...classAttr, ...styleAttr },
  },
  {
    types: ["table", "tableRow", "tableCell", "tableHeader"],
    attributes: { ...classAttr, ...styleAttr },
  },
];

import { Extension } from "@tiptap/core";
export const PreserveAttributes = Extension.create({
  name: "preserveAttributes",
  addGlobalAttributes() {
    return preservedGlobalAttributes as never;
  },
});

export function editorExtensions() {
  return [...articleExtensions(), PreserveAttributes];
}

const wordsOf = (html: string) => {
  const t = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();
  return t ? t.split(/\s+/).length : 0;
};
const imgsOf = (html: string) =>
  [...html.matchAll(/<img\b[^>]*\bsrc=(["'])(.*?)\1/gi)].map((m) => m[2]);
const linksOf = (html: string) =>
  [...html.matchAll(/<a\b[^>]*\bhref=(["'])(.*?)\1/gi)].map((m) => m[2]);

export type RoundTripReport = {
  ok: boolean;
  wordsBefore: number;
  wordsAfter: number;
  imagesBefore: number;
  imagesAfter: number;
  linksBefore: number;
  linksAfter: number;
  html: string;
};

/**
 * Load-and-resave simulation: parse the stored HTML through the editor
 * schema and serialize it back, then compare word/image/link counts.
 * Used by tests and by the editor UI warning banner.
 */
export function checkRoundTrip(html: string): RoundTripReport {
  const extensions = editorExtensions();
  const json = generateJSON(html || "<p></p>", extensions);
  const out = generateHTML(json, extensions);
  const report = {
    wordsBefore: wordsOf(html),
    wordsAfter: wordsOf(out),
    imagesBefore: imgsOf(html).length,
    imagesAfter: imgsOf(out).length,
    linksBefore: linksOf(html).length,
    linksAfter: linksOf(out).length,
    html: out,
  };
  return {
    ...report,
    ok:
      report.wordsAfter >= report.wordsBefore &&
      report.imagesAfter === report.imagesBefore &&
      report.linksAfter === report.linksBefore,
  };
}
