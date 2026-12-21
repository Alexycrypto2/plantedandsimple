import { createFileRoute } from "@tanstack/react-router";
import { gatewayFetch, type PaddleEnv } from "@/lib/paddle.server";
import cookbookAsset from "@/assets/cookbook.pdf.asset.json";

// Server-side origin for the CDN URL (relative paths won't resolve in the
// Worker fetch). We build an absolute URL from the incoming request host.
function buildAssetUrl(request: Request): string {
  const u = new URL(request.url);
  return `${u.protocol}//${u.host}${cookbookAsset.url}`;
}

// Anti-abuse: hard cap re-downloads per session so a shared/leaked
// session_id can't be used to seed a warez copy indefinitely.
const MAX_DOWNLOADS_PER_SESSION = 10;

export const Route = createFileRoute("/api/public/download/cookbook")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const transactionId =
          url.searchParams.get("session_id") ??
          url.searchParams.get("transaction_id") ??
          url.searchParams.get("_ptxn");
        const envParam = url.searchParams.get("env");
        const environment: PaddleEnv =
          envParam === "live" ? "live" : "sandbox";

        if (!transactionId || !/^[a-zA-Z0-9_]+$/.test(transactionId)) {
          return json(
            { error: "Missing or invalid transaction id" },
            { status: 400 },
          );
        }

        if (url.searchParams.get("provider") === "creem") {
          const { verifyCreemCheckout } = await import("@/lib/creem.server");
          const info = await verifyCreemCheckout(transactionId);
          let ok = info.paid && info.products.includes("cookbook");
          if (!ok) {
            try {
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const { data } = await supabaseAdmin.from("cookbook_downloads").select("id").eq("stripe_session_id", transactionId).maybeSingle();
              ok = Boolean(data);
            } catch { /* ignore */ }
          }
          if (!ok) return json({ error: "Payment not completed. Access denied." }, { status: 402 });
          const { fetchPaidPdf } = await import("@/lib/paid-pdf.server");
          const pdfRes = await fetchPaidPdf("cookbook/30-high-protein-plant-based-meals.pdf", buildAssetUrl(request));
          if (!pdfRes?.ok || !pdfRes.body) return json({ error: "Cookbook file is temporarily unavailable." }, { status: 502 });
          return new Response(pdfRes.body, { status: 200, headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="30-High-Protein-Plant-Based-Meals.pdf"', "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
        }
        // 1. Verify the transaction with Paddle on every request — the
        //    source of truth is Paddle, not a local cache. Blocks direct
        //    access without a real, paid Paddle checkout transaction.
        let email: string | null = null;
        try {
          const txRes = await gatewayFetch(
            environment,
            `/transactions/${encodeURIComponent(transactionId)}`,
          );
          if (!txRes.ok) {
            return json(
              { error: `Payment verification failed (${txRes.status}).` },
              { status: 403 },
            );
          }
          const txJson = await txRes.json();
          const status = txJson?.data?.status as string | undefined;
          if (
            status !== "completed" &&
            status !== "paid" &&
            status !== "billed"
          ) {
            return json(
              { error: "Payment not completed. Access denied." },
              { status: 402 },
            );
          }
          const { purchasedProducts } = await import('@/lib/purchased-products.server');
          if (!(await purchasedProducts(txJson.data, environment)).includes('cookbook')) {
            return json(
              { error: "This order is for a different product." },
              { status: 403 },
            );
          }
          const customerId: string | undefined = txJson?.data?.customer_id;
          if (customerId) {
            const cRes = await gatewayFetch(
              environment,
              `/customers/${encodeURIComponent(customerId)}`,
            );
            if (cRes.ok) {
              const cJson = await cRes.json();
              email = cJson?.data?.email ?? null;
            }
          }
        } catch (error) {
          return json(
            {
              error: `Payment verification failed: ${
                error instanceof Error ? error.message : "unknown error"
              }`,
            },
            { status: 403 },
          );
        }

        // 2. Best-effort tracking and download cap. Paddle already proved the
        //    payment, so a paused database must never block the PDF.
        try {
          const { supabaseAdmin } = await import(
            "@/integrations/supabase/client.server"
          );
          const { data: existing, error } = await supabaseAdmin
            .from("cookbook_downloads")
            .select("download_count")
            .eq("stripe_session_id", transactionId)
            .maybeSingle();
          if (!error && existing) {
            const nextCount = existing.download_count + 1;
            if (nextCount > MAX_DOWNLOADS_PER_SESSION) {
              return json(
                {
                  error:
                    "Download limit reached for this order. Please contact support@plantedandsimple.com if you need help.",
                },
                { status: 429 },
              );
            }
            await supabaseAdmin
              .from("cookbook_downloads")
              .update({
                download_count: nextCount,
                last_downloaded_at: new Date().toISOString(),
                email,
              })
              .eq("stripe_session_id", transactionId);
          }
          if (email) {
            await supabaseAdmin.from("subscribers").upsert(
              {
                email: email.toLowerCase(),
                source: "cookbook_purchase",
                stripe_session_id: transactionId,
              },
              { onConflict: "email", ignoreDuplicates: true },
            );
          }
        } catch {
          // Database unavailable — still deliver the paid file.
        }

        // 4. Stream the PDF from private storage behind our gate
        //    (legacy Lovable asset only as a migration fallback).
        const { fetchPaidPdf } = await import("@/lib/paid-pdf.server");
        const pdfRes = await fetchPaidPdf(
          "cookbook/30-high-protein-plant-based-meals.pdf",
          buildAssetUrl(request),
        );
        if (!pdfRes?.ok || !pdfRes.body) {
          return json(
            { error: "Cookbook file is temporarily unavailable." },
            { status: 502 },
          );
        }

        return new Response(pdfRes.body, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition":
              'attachment; filename="30-High-Protein-Plant-Based-Meals.pdf"',
            "Cache-Control": "private, no-store",
            "X-Robots-Tag": "noindex",
          },
        });
      },
    },
  },
});

function json(body: unknown, init: ResponseInit) {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...(init.headers ?? {}),
    },
  });
}
