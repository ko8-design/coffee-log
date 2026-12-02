import { describe, expect, it } from 'vitest';
import { FLAVOR_TONES, flavorTone, toneClass, toneOfTags } from './flavorTone';

describe('flavorTone', () => {
  it('maps preset tags to their tone', () => {
    expect(flavorTone('花香')).toBe('floral');
    expect(flavorTone('佛手柑')).toBe('citrus');
    expect(flavorTone('烟熏')).toBe('smoky');
  });

  it('gives a custom tag a stable tone from the same set', () => {
    const first = flavorTone('荔枝');
    expect(FLAVOR_TONES).toContain(first);
    expect(flavorTone('荔枝')).toBe(first);
    expect(flavorTone('  荔枝  ')).toBe(first);
  });

  it('ignores surrounding whitespace on preset tags', () => {
    expect(flavorTone(' 可可 ')).toBe('cocoa');
  });
});

describe('toneOfTags', () => {
  it('uses the first non-empty tag', () => {
    expect(toneOfTags(['', '莓果', '花香'])).toBe('berry');
  });

  it('returns null when there is no tag', () => {
    expect(toneOfTags([])).toBeNull();
    expect(toneOfTags(['   '])).toBeNull();
  });
});

describe('toneClass', () => {
  it('builds both classes for a tone', () => {
    expect(toneClass('grape')).toBe('tone-surface tone-grape');
  });

  it('returns an empty string without a tone', () => {
    expect(toneClass(null)).toBe('');
  });
});
