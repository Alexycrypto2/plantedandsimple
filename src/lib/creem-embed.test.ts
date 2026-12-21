import { describe, expect, it } from 'vitest';
import { creemSessionKey, CREEM_HEAD_LINKS, withCreemPreload } from './creem-embed';

describe('Creem checkout warming', () => {
  it('keys sessions by sorted selection, recovery and ref', () => {
    expect(creemSessionKey(['prep', 'cookbook'])).toBe(creemSessionKey(['cookbook', 'prep']));
    expect(creemSessionKey(['cookbook', 'prep', 'kit'], true)).not.toBe(
      creemSessionKey(['cookbook', 'prep', 'kit']),
    );
    expect(creemSessionKey(['cookbook'], false, 'REF1')).not.toBe(creemSessionKey(['cookbook']));
  });
  it('preloads embed script and merges into page head links', () => {
    expect(CREEM_HEAD_LINKS.some((l) => l.rel === 'preload' && l.href.endsWith('/embed.js'))).toBe(true);
    const head = withCreemPreload({ links: [{ rel: 'canonical', href: 'https://plantedandsimple.com/shop' }] });
    expect(head.links).toHaveLength(1 + CREEM_HEAD_LINKS.length);
    expect(head.links[0].rel).toBe('canonical');
  });
});
