export interface VividTone {
  name: string;
  bg: string;
}

export const VIVID_TONES: VividTone[] = [
  { name: 'orchid', bg: '#cf3897' },
  { name: 'periwinkle', bg: '#5151cd' },
  { name: 'lime', bg: '#5c7c2f' },
  { name: 'sun', bg: '#ab6400' },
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
