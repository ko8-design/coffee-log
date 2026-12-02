export const FLAVOR_TONES = [
  'floral',
  'jasmine',
  'citrus',
  'berry',
  'grape',
  'tropical',
  'honey',
  'blacktea',
  'cocoa',
  'smoky',
] as const;

export type FlavorTone = (typeof FLAVOR_TONES)[number];

const PRESET_TONES: Record<string, FlavorTone> = {
  花香: 'floral',
  茉莉: 'jasmine',
  柑橘: 'citrus',
  佛手柑: 'citrus',
  青苹果: 'citrus',
  草本: 'jasmine',
  莓果: 'berry',
  葡萄: 'grape',
  发酵: 'grape',
  酒香: 'grape',
  热带水果: 'tropical',
  蜂蜜: 'honey',
  焦糖: 'honey',
  坚果: 'cocoa',
  可可: 'cocoa',
  红茶: 'blacktea',
  木质: 'smoky',
  烟熏: 'smoky',
};

function hashOf(text: string): number {
  let hash = 0;
  for (const char of text) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 100000;
  }
  return hash;
}

export function flavorTone(tag: string): FlavorTone {
  const known = PRESET_TONES[tag.trim()];
  if (known) return known;
  return FLAVOR_TONES[hashOf(tag.trim()) % FLAVOR_TONES.length];
}

export function toneOfTags(tags: string[]): FlavorTone | null {
  const first = tags.find((tag) => tag.trim() !== '');
  return first ? flavorTone(first) : null;
}

export function toneClass(tone: FlavorTone | null): string {
  return tone ? `tone-surface tone-${tone}` : '';
}
