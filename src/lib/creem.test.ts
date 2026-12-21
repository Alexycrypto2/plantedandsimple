import { describe, expect, it } from 'vitest';
import { creemOfferKey, creemProductId, productsForCreemProductId } from './creem-offers';
import { creemOrderInfoFromCheckout, verifyCreemSignature } from './creem.server';

describe('Creem offers', () => {
  it('maps singles, bundles and recovery', () => {
    expect(creemOfferKey(['cookbook'])).toBe('cookbook');
    expect(creemOfferKey(['prep'])).toBe('prep');
    expect(creemOfferKey(['cookbook', 'kit'])).toBe('cookbook_kit');
    expect(creemOfferKey(['cookbook', 'prep', 'kit'])).toBe('complete');
    expect(creemOfferKey(['cookbook', 'prep', 'kit'], true)).toBe('complete_recovery');
  });
  it('uses hardcoded product defaults with env override allowed', () => {
    expect(creemProductId('cookbook', {})).toBe('prod_7U7dEQnhcdpUFhYfPnylgg');
    expect(creemProductId('kit', {})).toBe('prod_7LipmjAa0a0hxnE9DAlMCu');
    expect(creemProductId('prep', {})).toBe('prod_5sqxXp12MFZnDClEDJcUI1');
    expect(creemProductId('cookbook_prep', {})).toBe('prod_6HZKp2FQDLa4lmi0vbr8kQ');
    expect(creemProductId('cookbook_kit', {})).toBe('prod_3RTT10LlLzr8D3GFVVlMS6');
    expect(creemProductId('prep_kit', {})).toBe('prod_1tsOapPWjYGFV4HtRksHks');
    expect(creemProductId('complete', {})).toBe('prod_5O6cdSPAaFzSAzjsTphXIr');
    expect(creemProductId('complete_recovery', {})).toBe('prod_65YK1TZNazpAq9s99flOrw');
    expect(creemProductId('prep', { CREEM_PRODUCT_PREP: ' prod_prep ' })).toBe('prod_prep');
    expect(productsForCreemProductId('prod_prep', { CREEM_PRODUCT_PREP: 'prod_prep' })).toEqual(['prep']);
    expect(productsForCreemProductId('prod_5sqxXp12MFZnDClEDJcUI1', { CREEM_PRODUCT_PREP: 'prod_prep' })).toEqual(['prep']);
  });
});

describe('Creem webhook parsing', () => {
  it('reads paid bundle from metadata', () => {
    const info = creemOrderInfoFromCheckout({
      id: 'ch_1', status: 'completed', metadata: { products: 'cookbook,prep,kit' },
      customer: { email: 'a@example.com' }, order: { id: 'ord_1', status: 'paid' },
    });
    expect(info).toMatchObject({ paid: true, email: 'a@example.com', products: ['cookbook', 'prep', 'kit'], orderId: 'ord_1' });
  });
  it('verifies HMAC signature and rejects bad', async () => {
    process.env.CREEM_WEBHOOK_SECRET = 'test-secret';
    const body = '{"eventType":"checkout.completed"}';
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('test-secret'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
    const sig = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
    await expect(verifyCreemSignature(body, sig)).resolves.toBe(true);
    await expect(verifyCreemSignature(body, '00'.repeat(32))).resolves.toBe(false);
    delete process.env.CREEM_WEBHOOK_SECRET;
  });
});
