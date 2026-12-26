import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PACKAGES, packageTotal, type PackageId } from '@/lib/bundle-offers';
import { creemWarmHandlers } from '@/lib/creem-embed';
export function CheckoutOrder({ selected, prices, onChange, recovery = false }: {
  selected: PackageId[]; prices: Partial<Record<PackageId, number>>;
  onChange: (products: PackageId[]) => void; recovery?: boolean;
}) {
  const quote = packageTotal(selected, prices, recovery);
  const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  return <section className="mt-4 rounded-2xl border border-border bg-white/70 px-4 py-3" aria-label="Customize your order">
    <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Your order</h2>
    <div className="mt-1 divide-y divide-border/70">
      {PACKAGES.filter(p => prices[p.id] !== undefined).map(p => { const next = selected.includes(p.id) ? selected.filter(id => id !== p.id) : [...selected, p.id]; return <label key={p.id} className="flex cursor-pointer items-center gap-3 py-2.5" {...(next.length ? creemWarmHandlers(next, { recovery }) : {})}>
        <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-foreground">{p.title}</span><span className="text-xs text-muted-foreground">{money(prices[p.id] ?? 0)}</span></span>
        <Checkbox aria-label={p.title} checked={selected.includes(p.id)} disabled={selected.length === 1 && selected.includes(p.id)} onCheckedChange={checked => onChange(checked ? [...selected, p.id] : selected.filter(id => id !== p.id))} />
      </label>; })}
    </div>
    {selected.length < 3 && PACKAGES.every(p => prices[p.id] !== undefined) && <Button variant="outline" size="sm" className="mt-2 h-auto min-h-[44px] w-full whitespace-normal py-2 text-xs" {...creemWarmHandlers(['cookbook', 'prep', 'kit'], { recovery })} onClick={() => onChange(['cookbook', 'prep', 'kit'])}>Get all three — {money(recovery ? 2799 : 3099)}</Button>}
    <div className="mt-3 flex items-end justify-between gap-3 border-t border-border/70 pt-3" aria-live="polite">
      <div><p className="text-sm text-muted-foreground">{selected.length === 1 ? 'One payment · instant delivery' : `${selected.length} products · one payment`}</p>{quote.savings > 0 && <p className="mt-1 text-sm font-semibold text-primary">Save {money(quote.savings)} against buying separately</p>}</div>
      <p className="text-right"><span className="block text-xs text-muted-foreground">Before applicable tax</span><strong className="font-display text-2xl text-foreground" aria-label="Order total">{money(quote.total)}</strong></p>
    </div>
  </section>;
}