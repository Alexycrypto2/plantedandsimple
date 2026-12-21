export const CREEM_PRODUCT_LINKS = {
  "high-protein-cookbook": "https://www.creem.io/product/prod_7U7dEQnhcdpUFhYfPnylgg",
  "planning-kit": "https://www.creem.io/product/prod_7LipmjAa0a0hxnE9DAlMCu",
} as const;

export function creemLinkForSlug(slug: string): string | undefined {
  return CREEM_PRODUCT_LINKS[slug as keyof typeof CREEM_PRODUCT_LINKS];
}
