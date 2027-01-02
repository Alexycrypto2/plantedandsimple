import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { pageUrl, latestDate } from "@/lib/seo";
import { isDuplicateRecipeSlug } from "@/lib/duplicate-redirects";

const escapeXml = (value: string) => value.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c] ?? c);

interface SitemapEntry {
  path: string;
  changefreq?: "weekly" | "monthly";
  priority?: string;
  lastmod?: string;
}

interface SitemapRow {
  slug: string;
  lastmod?: string;
}

/** Valid ISO date for <lastmod>, or undefined. Never invents a freshness date. */
function lastmodOf(row: Record<string, unknown>): string | undefined {
  const updated = typeof row["updated_at"] === "string" ? row["updated_at"] : undefined;
  const published = typeof row["published_at"] === "string" ? row["published_at"] : undefined;
  return latestDate(updated, published);
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        try {
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key) throw new Error("Public content configuration is unavailable");
        const sb = createClient(url, key, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          global: { fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          } },
        });
        async function slugs(table: string, published: boolean, withDates = false): Promise<SitemapRow[]> {
          const result: SitemapRow[] = [];
          const pageSize = 500;
          for (let offset = 0; ; offset += pageSize) {
            let query = sb.from(table).select(withDates ? "slug, updated_at, published_at" : "slug").order("slug").range(offset, offset + pageSize - 1);
            if (published) query = query.eq("status", "published");
            const { data, error } = await query;
            if (error) throw new Error(`Sitemap content query failed: ${table} (${error.code})`);
            const rows = (data ?? []) as unknown as Array<Record<string, unknown>>;
            result.push(...rows.filter(row => row.slug).map(row => ({ slug: String(row.slug), lastmod: lastmodOf(row) })));
            if (rows.length < pageSize) break;
          }
          return result;
        }
        const [recipes, posts, products, collections] = await Promise.all([
          slugs("recipes", true, true), slugs("blog_posts", true, true), slugs("products", true), slugs("collections", false),
        ]);
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/shop", changefreq: "weekly", priority: "0.9" },
          { path: "/recipes", changefreq: "weekly", priority: "0.8" },
          { path: "/blog", changefreq: "weekly", priority: "0.8" },
          { path: "/free", changefreq: "monthly", priority: "0.7" },
          { path: "/prep", changefreq: "monthly", priority: "0.8" },
          { path: "/planning-kit", changefreq: "monthly", priority: "0.7" },
          { path: "/about", changefreq: "monthly", priority: "0.5" },
          { path: "/contact", changefreq: "monthly", priority: "0.4" },
          ...recipes.filter(r => !isDuplicateRecipeSlug(r.slug)).map(r => ({ path: `/recipes/${encodeURIComponent(r.slug)}`, priority: "0.6", lastmod: r.lastmod })),
          ...posts.map(r => ({ path: `/blog/${encodeURIComponent(r.slug)}`, priority: "0.8", lastmod: r.lastmod })),
          ...products.map(r => ({ path: `/shop/${encodeURIComponent(r.slug)}` })),
          ...collections.map(r => ({ path: `/collections/${encodeURIComponent(r.slug)}` })),
        ];

        const urls = entries.map(
          (e) =>
            `  <url>\n    <loc>${escapeXml(pageUrl(e.path))}</loc>${e.lastmod ? `\n    <lastmod>${escapeXml(e.lastmod)}</lastmod>` : ""}${e.changefreq ? `\n    <changefreq>${e.changefreq}</changefreq>` : ""}${e.priority ? `\n    <priority>${e.priority}</priority>` : ""}\n  </url>`,
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
        } catch (error) {
          console.error("Sitemap unavailable", error instanceof Error ? error.message : "Content query failed");
          return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Content-Type": "text/plain", "Cache-Control": "no-store", "Retry-After": "300" } });
        }
      },
    },
  },
});
