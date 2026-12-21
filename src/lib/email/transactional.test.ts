import { describe, expect, it, vi } from "vitest";
import {
  alreadySent,
  deliverTransactional,
  deterministicMessageId,
} from "./transactional.server";

function fakeSupabase(sentRows: unknown[] = []) {
  const inserts: any[] = [];
  const client = {
    from: () => ({
      insert: async (row: any) => {
        inserts.push(row);
        return { error: null };
      },
      select: () => ({
        eq: () => ({
          eq: () => ({
            limit: () => ({
              maybeSingle: async () => ({ data: sentRows[0] ?? null }),
            }),
          }),
        }),
      }),
    }),
  };
  return { client, inserts };
}

const email = {
  email: "buyer@example.com",
  templateName: "cookbook-download",
  subject: "Your cookbook",
  html: "<p>hi</p>",
  text: "hi",
  messageId: "11111111-2222-3333-4444-555555555555",
};

describe("deliverTransactional", () => {
  it("sends via Brevo and logs sent", async () => {
    const { client, inserts } = fakeSupabase();
    const send = vi.fn(async () => true);
    await expect(deliverTransactional(client, email, send)).resolves.toBe(true);
    expect(send).toHaveBeenCalledWith({
      to: "buyer@example.com",
      subject: "Your cookbook",
      html: "<p>hi</p>",
      text: "hi",
      tags: ["cookbook-download"],
    });
    expect(inserts).toEqual([
      expect.objectContaining({ status: "sent", template_name: "cookbook-download" }),
    ]);
  });

  it("reports failure instead of queueing when Brevo fails", async () => {
    const { client, inserts } = fakeSupabase();
    const send = vi.fn(async () => false);
    await expect(deliverTransactional(client, email, send)).resolves.toBe(false);
    expect(inserts).toEqual([
      expect.objectContaining({ status: "failed", error_message: "Brevo send failed" }),
    ]);
  });

  it("reports failure when the sender throws", async () => {
    const { client, inserts } = fakeSupabase();
    const send = vi.fn(async () => {
      throw new Error("network");
    });
    await expect(deliverTransactional(client, email, send)).resolves.toBe(false);
    expect(inserts[0]).toMatchObject({ status: "failed" });
  });
});

describe("deterministicMessageId", () => {
  it("is stable per key and differs across keys", async () => {
    const a = await deterministicMessageId("cookbook-download-txn_1");
    const b = await deterministicMessageId("cookbook-download-txn_1");
    const c = await deterministicMessageId("cookbook-download-txn_2");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });
});

describe("alreadySent", () => {
  it("detects a previous sent log row", async () => {
    const { client } = fakeSupabase([{ id: "x" }]);
    await expect(alreadySent(client, email.messageId)).resolves.toBe(true);
    const empty = fakeSupabase();
    await expect(alreadySent(empty.client, email.messageId)).resolves.toBe(false);
  });
});
