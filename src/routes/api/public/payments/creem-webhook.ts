import { createFileRoute } from '@tanstack/react-router';
import { PACKAGES } from '@/lib/bundle-offers';
import { alreadySent, deliverTransactional, deterministicMessageId } from '@/lib/email/transactional.server';

const ORIGIN = 'https://plantedandsimple.com';

export const Route = createFileRoute('/api/public/payments/creem-webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        const { verifyCreemSignature, creemOrderInfoFromCheckout } = await import('@/lib/creem.server');
        if (!(await verifyCreemSignature(raw, request.headers.get('creem-signature')))) {
          return new Response('Invalid signature', { status: 401 });
        }
        let event: any;
        try { event = JSON.parse(raw); } catch { return new Response('Bad JSON', { status: 400 }); }
        if (event?.eventType !== 'checkout.completed') return Response.json({ ok: true, ignored: event?.eventType });
        const checkout = event.object ?? {};
        const info = creemOrderInfoFromCheckout(checkout);
        const transactionId = info.orderId ?? info.checkoutId;
        if (!transactionId || !info.products.length) return Response.json({ ok: true, ignored: 'unrecognized_product' });
        const email = info.email?.toLowerCase() ?? null;
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');

        // Order records + entitlements (idempotent upserts keyed by Creem order id).
        if (info.products.includes('prep')) {
          const { error } = await supabaseAdmin.from('prep_purchases')
            .upsert({ transaction_id: transactionId, email, environment: 'live' }, { onConflict: 'transaction_id', ignoreDuplicates: true });
          if (error) return Response.json({ error: 'Access could not be recorded.' }, { status: 503 });
        }
        if (info.products.includes('cookbook')) {
          const { error } = await supabaseAdmin.from('cookbook_downloads')
            .upsert({ stripe_session_id: transactionId, email, download_count: 0 }, { onConflict: 'stripe_session_id', ignoreDuplicates: true });
          if (error) return Response.json({ error: 'Download order could not be recorded.' }, { status: 503 });
        }
        if (!email) return Response.json({ ok: true, skipped: 'no_email' });
        await supabaseAdmin.from('subscribers').upsert(
          { email, source: 'creem_purchase', stripe_session_id: transactionId },
          { onConflict: 'email', ignoreDuplicates: true },
        );
        try {
          const { brevoAddContact } = await import('@/lib/brevo.server');
          await brevoAddContact(email, 'buyer', { PRODUCT: info.products.join('+'), CUSTOMER_TYPE: 'paid_buyer' });
        } catch (e) { console.error('Brevo buyer sync failed', e); }

        const messageId = await deterministicMessageId(`creem-${transactionId}`);
        if (await alreadySent(supabaseAdmin, messageId)) return Response.json({ ok: true, already_sent: true });
        const url = `${ORIGIN}/thank-you?provider=creem&checkout_id=${encodeURIComponent(info.checkoutId ?? transactionId)}`;
        const titles = PACKAGES.filter((p) => info.products.includes(p.id)).map((p) => p.title);
        const ok = await deliverTransactional(supabaseAdmin, {
          email, templateName: 'creem-order-access', messageId,
          subject: 'Your Planted & Simple order is ready',
          html: `<h1>Your order is ready</h1><p>Thank you for your purchase. Your order includes:</p><ul>${titles.map((t) => `<li>${t.replace(/&/g, '&amp;')}</li>`).join('')}</ul><p><a href="${url}">Open your downloads and access page</a></p><p>Use your purchase email to sign in to the Meal Prep System when included. Questions? support@plantedandsimple.com</p>`,
          text: `Your order is ready: ${titles.join(', ')}. Open your downloads and access page: ${url}. Questions? support@plantedandsimple.com`,
        });
        return Response.json(ok ? { ok: true, sent: true } : { error: 'Delivery is retrying.' }, { status: ok ? 200 : 503 });
      },
    },
  },
});
