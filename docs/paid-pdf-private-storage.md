# Paid PDF private storage (Lovable asset migration)

The paid cookbook and planning-kit PDFs are **not** committed to this repo and
must never be placed under `public/` — anything there is downloadable by URL
without payment. They are streamed by the gated download routes
(`/api/public/download/cookbook`, `/api/public/download/planning-kit`) only
after Paddle payment verification, from a private Supabase Storage bucket
(`src/lib/paid-pdf.server.ts`).

## One-time setup (Alexy, ~5 minutes, before merging/deploying this branch)

1. Supabase dashboard → project **plantedandsimple@gmail.com's Project**
   (Planted&Simple org) → **Storage** → **New bucket**.
   - Name: `paid-pdfs`
   - **Public bucket: OFF** (private).
   - Optional: file size limit 20 MB, allowed MIME type `application/pdf`.
   - Do **not** add any storage policies. The server uses the service-role
     key (`SUPABASE_SERVICE_ROLE_KEY`, already set in Cloudflare), which
     bypasses RLS; anon/authenticated users get no access.
   - Alternative: apply `supabase/migrations/20261221163000_paid_pdfs_bucket.sql`.
2. Upload the two paid files into the bucket with these exact paths
   (create the folders in the dashboard upload dialog):
   - `cookbook/30-high-protein-plant-based-meals.pdf` (11,737,120 bytes)
   - `planning-kit/planning-kit.pdf` (3,478,204 bytes)
   Local copies were saved outside the repo at
   `~/workspace/plantedandsimple/private-paid-pdfs/` on 2026-12-21
   (downloaded from the live Lovable asset URLs, sizes verified against the
   `.asset.json` pointers). Do not commit or share them.
3. Cloudflare Pages → `plantedandsimple-staging` → Settings → Production →
   Variables and secrets: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
   are already set. Optionally set `PAID_PDF_BUCKET=paid-pdfs` (this is the
   default in code, so it can be skipped).

## Migration bridge and cutover

Until the bucket is populated, `fetchPaidPdf` falls back to the legacy
Lovable asset URL on the request host (pre-migration behaviour; works on the
Lovable-hosted live site, 404s on Cloudflare staging). After verifying a paid
download on staging, set `PAID_PDF_ALLOW_LEGACY_FALLBACK=false` in Cloudflare
so paid files are served exclusively from private storage, then redeploy.

## Verify on staging

- `GET /api/public/download/cookbook` without `session_id` → 400.
- With a real paid Paddle transaction (`?session_id=...&env=live`) → PDF
  attachment `30-High-Protein-Plant-Based-Meals.pdf`, `Cache-Control: private, no-store`.
- Same for `/api/public/download/planning-kit` with a planning-kit order;
  a cookbook-only order must get 403.
- Direct bucket URL without auth must not return the file (private bucket).

## Public assets in this branch

All other Lovable assets (50 `.asset.json` pointers excluding the two paid
PDFs, plus 62 `bundled-images.json` entries = 112 files, 60,204,794 bytes)
were downloaded from the live site and committed under `public/__l5e/...` at
their original paths, so existing code, bundled-image redirects, and
database-embedded blog HTML keep working unchanged on Cloudflare. Largest
file is the free cookbook PDF (5,527,915 bytes), under the Cloudflare Pages
25 MiB per-file limit.
