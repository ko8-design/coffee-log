export interface VividTone {
  name: string;
  bg: string;
}

export const VIVID_TONES: VividTone[] = [
  {
    name: 'orchid',
    bg: 'linear-gradient(155deg, #d653be 0%, #c936ae 55%, #8e0e60 100%)',
  },
  {
    name: 'periwinkle',
    bg: 'linear-gradient(155deg, #857cf0 0%, #6e63d6 55%, #4a3fb0 100%)',
  },
  {
    name: 'lime',
    bg: 'linear-gradient(155deg, #a9c93f 0%, #7e9c25 55%, #4f640f 100%)',
  },
  {
    name: 'sun',
    bg: 'linear-gradient(155deg, #e0a52f 0%, #b47c12 55%, #77500a 100%)',
  },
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
