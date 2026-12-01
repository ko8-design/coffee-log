import { describe, expect, it } from 'vitest';
import { fitWithin, formatBytes, PHOTO_TARGET_BYTES } from './photo';

describe('fitWithin', () => {
  it('scales the long edge down to the limit', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it('leaves images at or under the limit untouched', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(1600, 1600, 1600)).toEqual({ width: 1600, height: 1600 });
  });

  it('never returns an edge smaller than one pixel', () => {
    expect(fitWithin(0, 0, 1600)).toEqual({ width: 1, height: 1 });
  });

  it('rounds scaled edges up so nothing collapses to zero', () => {
    expect(fitWithin(1601, 3, 1600)).toEqual({ width: 1600, height: 3 });
  });
});

describe('formatBytes', () => {
  it('formats whole kilobytes and one-decimal megabytes', () => {
    expect(formatBytes(PHOTO_TARGET_BYTES)).toBe('80 KB');
    expect(formatBytes(1.2 * 1024 * 1024)).toBe('1.2 MB');
  });

  it('formats values under a kilobyte as bytes', () => {
    expect(formatBytes(512)).toBe('512 B');
  });

  it('formats large sizes past a megabyte', () => {
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});
