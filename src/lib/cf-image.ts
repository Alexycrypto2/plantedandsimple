/**
 * Cloudflare Image Transformations (free 5,000 unique/month, enabled Dec 22).
 * Rewrite Supabase-backed image URLs so Cloudflare serves a smaller cached
 * WebP/AVIF copy instead of Supabase serving the original every time
 * (Supabase egress was 6.62GB / 5GB free limit).
 * One fixed width per image type keeps unique transformations low.
 * Anything not clearly a public image is returned unchanged (paid PDFs,
 * private files, data/blob URLs, already-transformed URLs).
 */
export type CfImageWidth = 600 | 1000 | 1200;

const ELIGIBLE =
  /^(?:https?:\/\/(?:www\.)?plantedandsimple\.com)?(\/api\/public\/img\/(?:media|ai-images)\/[^\s"'<>]+)$/i;
const SUPABASE =
  /^https:\/\/[a-z0-9-]+\.supabase\.co(\/storage\/v1\/object\/public\/(?:media|ai-images)\/[^\s"'<>]+)$/i;

export function cfImage(url: string | null | undefined, width: CfImageWidth): string | undefined {
  if (!url) return undefined;
  const clean = url.trim();
  if (!clean || clean.startsWith("data:") || clean.startsWith("blob:")) return clean || undefined;
  if (clean.includes("/cdn-cgi/image/")) return clean;
  if (/\.pdf($|\?)/i.test(clean) || /paid-pdfs/i.test(clean)) return clean;
  const local = ELIGIBLE.exec(clean);
  if (local) return `/cdn-cgi/image/width=${width},quality=80,format=auto${local[1]}`;
  const remote = SUPABASE.exec(clean);
  if (remote) return `/cdn-cgi/image/width=${width},quality=80,format=auto${clean}`;
  return clean;
}

/** Rewrite every eligible <img src> in reader-facing blog HTML (width 1000). */
export function cfImageHtml(html: string): string {
  return (html ?? "").replace(/<img\b[^>]*>/gi, (tag) =>
    tag.replace(/\bsrc=([\"'])(.*?)\1/i, (all, q: string, src: string) => {
      const next = cfImage(src.replace(/&amp;/g, "&"), 1000);
      return next && next !== src ? `src=${q}${next}${q}` : all;
    }),
  );
}
