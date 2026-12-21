// Transactional email delivery — Brevo direct only.
//
// The old fallback enqueued into the Lovable email queue
// (`enqueue_email` / `transactional_emails`), whose processor only runs on
// Lovable. Off Lovable those messages sat queued forever while callers were
// told delivery succeeded. Now a Brevo failure is reported as a failure so
// the caller (e.g. the Paddle webhook) can return an error and be retried.

type SupabaseAdminClient = any;

export type TransactionalEmail = {
  email: string;
  templateName: string;
  subject: string;
  html: string;
  text?: string;
  messageId: string;
};

type Sender = (opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  tags?: string[];
}) => Promise<boolean>;

/** Stable UUID-shaped id for an idempotency key, so webhook retries reuse it. */
export async function deterministicMessageId(key: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  );
  const hex = Array.from(new Uint8Array(digest))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** True when this exact message was already delivered via Brevo. */
export async function alreadySent(
  supabase: SupabaseAdminClient,
  messageId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("email_send_log")
    .select("id")
    .eq("message_id", messageId)
    .eq("status", "sent")
    .limit(1)
    .maybeSingle();
  return Boolean(data);
}

/**
 * Sends via Brevo and logs the outcome. Returns false on failure — never
 * queues into the Lovable email queue.
 */
export async function deliverTransactional(
  supabase: SupabaseAdminClient,
  o: TransactionalEmail,
  send?: Sender,
): Promise<boolean> {
  const sender =
    send ??
    (async (opts) => {
      const { brevoSendEmail } = await import("@/lib/brevo.server");
      return brevoSendEmail(opts);
    });

  let ok = false;
  try {
    ok = await sender({
      to: o.email,
      subject: o.subject,
      html: o.html,
      text: o.text,
      tags: [o.templateName],
    });
  } catch (err) {
    console.error("[email] Brevo send threw", err);
    ok = false;
  }

  await supabase.from("email_send_log").insert({
    message_id: o.messageId,
    template_name: o.templateName,
    recipient_email: o.email,
    status: ok ? "sent" : "failed",
    ...(ok ? {} : { error_message: "Brevo send failed" }),
  });
  return ok;
}
