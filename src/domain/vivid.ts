export interface VividTone {
  name: string;
  bg: string;
}

export const VIVID_TONES: VividTone[] = [
  { name: 'orchid', bg: '#c936ae' },
  { name: 'periwinkle', bg: '#6e63d6' },
  { name: 'lime', bg: '#7e9c25' },
  { name: 'sun', bg: '#b47c12' },
];

function hash(text: string): number {
  let value = 0;
  for (const char of text) {
    value = (value * 31 + (char.codePointAt(0) ?? 0)) % 100000;
  }
  return value;
}

export function stableIndex(text: string, mod: number): number {
  if (mod <= 0) return 0;
  return hash(text) % mod;
}

export function vividOf(id: string): VividTone {
  return VIVID_TONES[stableIndex(id, VIVID_TONES.length)];
}
