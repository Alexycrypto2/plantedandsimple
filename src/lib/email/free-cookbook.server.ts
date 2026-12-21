import * as React from "react";
import { render } from "react-email";
import { template } from "@/lib/email-templates/free-cookbook";
import freeCookbookAsset from "@/assets/free-cookbook.pdf.asset.json";


function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function enqueueFreeCookbookEmail(email: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const normalizedEmail = email.trim().toLowerCase();
  const { data: suppressed, error: suppressionError } = await supabaseAdmin
    .from("suppressed_emails")
    .select("id")
    .eq("email", normalizedEmail)
    .maybeSingle();
  if (suppressionError) throw new Error("We couldn't verify email delivery status. Please try again.");
  if (suppressed) return { queued: false, reason: "suppressed" as const };

  const idempotencyKey = `free-cookbook-${normalizedEmail}`;
  const { data: sentBefore } = await supabaseAdmin
    .from("email_send_log")
    .select("id")
    .eq("template_name", "free-cookbook")
    .eq("recipient_email", normalizedEmail)
    .in("status", ["sent", "delivered"])
    .limit(1)
    .maybeSingle();
  if (sentBefore) return { queued: false, reason: "already_queued" as const };

  const { data: existingToken } = await supabaseAdmin
    .from("email_unsubscribe_tokens")
    .select("token, used_at")
    .eq("email", normalizedEmail)
    .maybeSingle();
  if (existingToken?.used_at) return { queued: false, reason: "suppressed" as const };

  // Token prep is best-effort: a database hiccup must never stop the email.
  let unsubscribeToken = existingToken?.token ?? randomToken();
  if (!existingToken) {
    try {
      const { error: tokenError } = await supabaseAdmin
        .from("email_unsubscribe_tokens")
        .insert({ token: unsubscribeToken, email: normalizedEmail });
      if (tokenError) {
        const { data: storedToken } = await supabaseAdmin
          .from("email_unsubscribe_tokens")
          .select("token")
          .eq("email", normalizedEmail)
          .maybeSingle();
        unsubscribeToken = storedToken?.token ?? unsubscribeToken;
      }
    } catch {
      // keep the in-memory token
    }
  }

  const cookbookPageUrl = "https://plantedandsimple.com/free-cookbook";
  const element = React.createElement(template.component, { downloadUrl: cookbookPageUrl });
  const html = await render(element);
  const text = await render(element, { plainText: true });
  // This template uses a fixed subject. Keeping it as a string also avoids
  // narrowing a `satisfies TemplateEntry` literal through an impossible branch.
  const subject: string = template.subject;

  // Brevo direct only — the Lovable email queue has no processor off
  // Lovable, so queueing there would silently lose the email. The instant
  // download on /free-cookbook remains available either way.
  const { deliverTransactional, deterministicMessageId } = await import(
    "@/lib/email/transactional.server"
  );
  const ok = await deliverTransactional(supabaseAdmin, {
    email: normalizedEmail,
    templateName: "free-cookbook",
    subject,
    html,
    text,
    messageId: await deterministicMessageId(idempotencyKey),
  });
  return ok
    ? { queued: true, reason: "sent" as const }
    : { queued: false, reason: "send_failed" as const };
}
