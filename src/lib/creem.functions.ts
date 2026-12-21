import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import type { PackageId } from './bundle-offers';

const productsSchema = z.array(z.enum(['cookbook', 'prep', 'kit'])).min(1).max(3);

export const createCreemCheckoutSession = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    products: productsSchema,
    recovery: z.boolean().optional(),
    ref: z.string().max(100).optional(),
    customerEmail: z.string().email().optional(),
  }))
  .handler(async ({ data }) => {
    const { createCreemCheckout } = await import('./creem.server');
    return createCreemCheckout({ ...data, products: data.products as PackageId[] });
  });

export const verifyCreemPayment = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ checkoutId: z.string().min(3).max(200) }))
  .handler(async ({ data }) => {
    const { verifyCreemCheckout } = await import('./creem.server');
    const info = await verifyCreemCheckout(data.checkoutId);
    if (!info.paid || !info.products.length) {
      // Webhook may have recorded it already (order-id return / API lag).
      try {
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const [{ data: prep }, { data: cookbook }] = await Promise.all([
          supabaseAdmin.from('prep_purchases').select('email').eq('transaction_id', data.checkoutId).maybeSingle(),
          supabaseAdmin.from('cookbook_downloads').select('email').eq('stripe_session_id', data.checkoutId).maybeSingle(),
        ]);
        const products: PackageId[] = [
          ...(cookbook ? ['cookbook' as const] : []),
          ...(prep ? ['prep' as const] : []),
        ];
        if (products.length) return { paid: true, email: prep?.email ?? cookbook?.email ?? null, products, orderId: data.checkoutId };
      } catch { /* fall through */ }
      return { paid: false, email: null, products: [] as PackageId[], orderId: null, reason: 'Payment is still being confirmed. Refresh in a moment or check your email.' };
    }
    return { paid: true, email: info.email, products: info.products, orderId: info.orderId ?? info.checkoutId };
  });
