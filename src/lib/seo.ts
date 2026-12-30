export const SITE_URL = "https://plantedandsimple.com";
export const SITE_NAME = "PlantedAndSimple";

export function pageUrl(path: string) {
  if (!path || path === "/") return SITE_URL;
  return `${SITE_URL}${path.replace(/\/+$/, "")}`;
}

/** Human-readable content date, e.g. December 29, 2026. Empty for missing/invalid dates. */
export function formatContentDate(value?: string | null) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

/** True only when the update is on a later UTC day than publication, so same-day edits do not churn the visible date. */
export function isUpdatedAfterPublished(published?: string | null, updated?: string | null) {
  if (!published || !updated) return false;
  const p = new Date(published), u = new Date(updated);
  return !Number.isNaN(p.getTime()) && !Number.isNaN(u.getTime()) && u.toISOString().slice(0, 10) > p.toISOString().slice(0, 10);
}

/** Latest valid ISO date among the inputs, or undefined. Keeps dateModified/lastmod from predating publication. */
export function latestDate(...values: Array<string | null | undefined>) {
  let best: Date | undefined;
  for (const v of values) {
    if (!v) continue;
    const d = new Date(v);
    if (!Number.isNaN(d.getTime()) && (!best || d > best)) best = d;
  }
  return best?.toISOString();
}

export function plainDescription(value: string) {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
}

/** Adds matching og:image + twitter:image tags for an absolute https image. */
export function withImage<T extends { meta: object[] }>(head: T, image: string): T {
  return { ...head, meta: [...head.meta, { property: "og:image", content: image }, { name: "twitter:image", content: image }] };
}

export function pageHead(path: string, title: string, description: string, type = "website") {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:url", content: pageUrl(path) },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: pageUrl(path) }],
  };
}

export function jsonLd(data: Record<string, unknown>) {
  return { type: "application/ld+json", children: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export function breadcrumbs(section: string, sectionPath: string, title: string, path: string) {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: pageUrl("/") },
      { "@type": "ListItem", position: 2, name: section, item: pageUrl(sectionPath) },
      { "@type": "ListItem", position: 3, name: title, item: pageUrl(path) },
    ],
  });
}

export function productSchema(product: {
  title: string; description: string; slug: string; cover_image_url: string | null;
  price_cents: number; currency: string; paddle_price_external_id: string | null;
}) {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: plainDescription(product.description),
    url: pageUrl(`/shop/${encodeURIComponent(product.slug)}`),
    image: product.cover_image_url?.startsWith("https://") ? product.cover_image_url : undefined,
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: product.paddle_price_external_id ? {
      "@type": "Offer",
      url: pageUrl(`/shop/${encodeURIComponent(product.slug)}`),
      price: (product.price_cents / 100).toFixed(2),
      priceCurrency: product.currency.toUpperCase(),
      availability: "https://schema.org/InStock",
    } : undefined,
  });
}
/** Turns a relative image path into an absolute https URL for social share tags. */
export function absoluteImage(src?: string | null) {
  if (!src) return undefined;
  if (src.startsWith("https://")) return src;
  if (src.startsWith("/")) return pageUrl(src);
  return undefined;
}
