// Paid PDFs live in a PRIVATE Supabase Storage bucket and are only streamed
// after the caller has verified payment with Paddle. They must never be
// committed under public/ (that would make them downloadable by URL).
//
// Setup (see docs/paid-pdf-private-storage.md):
//   bucket:  process.env.PAID_PDF_BUCKET ?? "paid-pdfs"  (private, no policies)
//   objects: cookbook/30-high-protein-plant-based-meals.pdf
//            planning-kit/planning-kit.pdf
// Access uses the service-role client, which bypasses storage RLS, so no
// public/anon policies should ever be added to this bucket.
export async function fetchPaidPdf(
  objectPath: string,
  legacyAssetUrl: string,
): Promise<Response | null> {
  try {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const bucket = process.env.PAID_PDF_BUCKET || "paid-pdfs";
    const { data, error } = await supabaseAdmin.storage
      .from(bucket)
      .download(objectPath);
    if (!error && data) {
      return new Response(data.stream(), {
        status: 200,
        headers: { "Content-Type": "application/pdf" },
      });
    }
    console.error(
      `[paid-pdf] private download failed for ${bucket}/${objectPath}:`,
      error?.message ?? "empty response",
    );
  } catch (error) {
    console.error("[paid-pdf] private storage unavailable:", error);
  }

  // Migration bridge only: until the private bucket is populated and
  // verified on staging, fall back to the legacy Lovable asset URL (the
  // pre-migration behaviour). Set PAID_PDF_ALLOW_LEGACY_FALLBACK=false in
  // Cloudflare once private delivery is verified, so paid files are served
  // exclusively from private storage after cutover.
  if (process.env.PAID_PDF_ALLOW_LEGACY_FALLBACK !== "false") {
    const res = await fetch(legacyAssetUrl);
    if (res.ok && res.body) return res;
  }
  return null;
}
