import { beforeEach, describe, expect, it, vi } from 'vitest';
const provider = vi.hoisted(() => ({ gateway: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => ({ inputValidator: () => ({ handler: (handler: any) => handler }) }) }));
vi.mock('@/lib/paddle.server', () => ({ gatewayFetch: provider.gateway }));
vi.mock('./products.functions', () => ({
  listPublishedProducts: vi.fn(async () => [
    { slug: 'high-protein-cookbook', currency: 'USD', price_cents: 999 },
    { slug: 'meal-prep-system', currency: 'USD', price_cents: 2700 },
    { slug: 'planning-kit', currency: 'USD', price_cents: 499 },
  ]),
}));
import { preparePackageCheckout, resolvePaddlePrice, verifyCookbookPayment } from './payments.functions';
import { knownLivePaddlePriceId, selectPaddleBundlePrice, selectPaddlePrice } from './bundle-offers';
beforeEach(() => provider.gateway.mockReset());
describe('A bundle purchase unlocks only the products paid for', () => {
  it('A buyer of all three packages receives cookbook, prep and kit access', async () => {
    provider.gateway.mockResolvedValue(Response.json({ data: { status: 'completed', items: [{ price: { import_meta: { external_id: 'complete_bundle_onetime' } } }] } }));
    const result = await verifyCookbookPayment({ data: { transactionId: 'txn_bundle', environment: 'sandbox' } });
    expect(result).toMatchObject({ paid: true, products: ['cookbook', 'prep', 'kit'] });
  });
  it('A buyer of cookbook and kit receives no prep access', async () => {
    provider.gateway.mockResolvedValue(Response.json({ data: { status: 'paid', items: [{ price: { import_meta: { external_id: 'cookbook_kit_bundle_onetime' } } }] } }));
    const result = await verifyCookbookPayment({ data: { transactionId: 'txn_pair', environment: 'sandbox' } });
    expect(result).toMatchObject({ paid: true, products: ['cookbook', 'kit'] });
  });
  it('A buyer cannot claim the full package by changing checkout labels', async () => {
    provider.gateway.mockResolvedValue(Response.json({ data: { status: 'completed', custom_data: { productSlug: 'bundle-full' }, items: [{ price: { import_meta: { external_id: 'planning_kit_onetime' } } }] } }));
    const result = await verifyCookbookPayment({ data: { transactionId: 'txn_kit', environment: 'sandbox' } });
    expect(result).toMatchObject({ paid: true, products: ['kit'] });
  });
});
describe('Paddle price lookup', () => {
  it('skips archived/stale first result and selects active matching amount', () => {
    const prices = [
      { id: 'old', status: 'archived', unit_price: { amount: '399', currency_code: 'USD' } },
      { id: 'stale', status: 'active', unit_price: { amount: '399', currency_code: 'USD' } },
      { id: 'current', status: 'active', unit_price: { amount: '499', currency_code: 'USD' } },
    ];
    expect(selectPaddlePrice(prices, 499)?.id).toBe('current');
    expect(selectPaddlePrice(prices, 999)).toBeUndefined();
  });
  it('maps known live single-product external IDs without using sandbox IDs', () => {
    expect(knownLivePaddlePriceId('high_protein_cookbook_onetime', 'live')).toBe('pri_01kwfq9jw2badg9mr4ez8mh3j3');
    expect(knownLivePaddlePriceId('prep_system_onetime', 'live')).toBe('pri_01macprkgxadmwff1bnzm2resb');
    expect(knownLivePaddlePriceId('planning_kit_onetime', 'live')).toBe('pri_01macpsfjz97myvc2sd399t1tb');
    expect(knownLivePaddlePriceId('planning_kit_onetime', 'sandbox')).toBeUndefined();
  });
  it('resolves and prepares known live prices with no Paddle API call', async () => {
    provider.gateway.mockResolvedValue(new Response('{}', { status: 401 }));
    await expect(resolvePaddlePrice({ data: { priceId: 'prep_system_onetime', environment: 'live' } }))
      .resolves.toBe('pri_01macprkgxadmwff1bnzm2resb');
    await expect(preparePackageCheckout({ data: { products: ['kit'], recovery: false, environment: 'live' } }))
      .resolves.toMatchObject({ priceId: 'pri_01macpsfjz97myvc2sd399t1tb', total: 499 });
    expect(provider.gateway).not.toHaveBeenCalled();
  });
  it('falls back to active catalog amount/product matching for bundles', async () => {
    provider.gateway
      .mockResolvedValueOnce(new Response('{}', { status: 401 }))
      .mockResolvedValueOnce(Response.json({ data: [
        { id: 'pri_other', status: 'active', name: 'Other offer', unit_price: { amount: '1199', currency_code: 'USD' }, product: { name: 'Unrelated' } },
        { id: 'pri_bundle', status: 'active', name: 'Cookbook and planning kit bundle', unit_price: { amount: '1199', currency_code: 'USD' }, product: { name: 'Cookbook Kit Bundle' } },
      ] }));
    await expect(preparePackageCheckout({ data: { products: ['cookbook', 'kit'], recovery: false, environment: 'live' } }))
      .resolves.toMatchObject({ priceId: 'pri_bundle', total: 1199 });
    expect(provider.gateway).toHaveBeenNthCalledWith(2, 'live', '/prices?status=active&include=product&per_page=200');
  });
  it('does not guess between equally plausible bundle prices', () => {
    const prices = [
      { id: 'a', status: 'active', name: 'Bundle', unit_price: { amount: '1199', currency_code: 'USD' } },
      { id: 'b', status: 'active', name: 'Bundle', unit_price: { amount: '1199', currency_code: 'USD' } },
    ];
    expect(selectPaddleBundlePrice(prices, 1199, 'cookbook_kit_bundle_onetime', ['cookbook', 'kit'])).toBeUndefined();
  });
});
