import { describe, expect, it } from 'vitest';
import { VIVID_TONES, stableIndex, vividOf } from './vivid';

describe('vividOf', () => {
  it('returns a tone for any id and keeps it stable', () => {
    const tone = vividOf('bean-1');
    expect(VIVID_TONES).toContain(tone);
    expect(vividOf('bean-1')).toBe(tone);
  });

  it('gives different ids different colours often enough', () => {
    const used = new Set(
      Array.from({ length: 24 }, (_, index) => vividOf(`bean-${index}`).name),
    );
    expect(used.size).toBeGreaterThan(2);
  });
});

describe('stableIndex', () => {
  it('stays inside the modulus', () => {
    for (let i = 0; i < 30; i += 1) {
      const index = stableIndex(`id-${i}`, 3);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(3);
    }
  });

  it('returns 0 for a zero modulus', () => {
    expect(stableIndex('anything', 0)).toBe(0);
  });
});
