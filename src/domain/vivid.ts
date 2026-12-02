export interface VividTone {
  name: string;
  bg: string;
}

export const VIVID_TONES: VividTone[] = [
  { name: 'iris', bg: 'linear-gradient(150deg, #7a5cff 0%, #5433e8 58%, #3b22b8 100%)' },
  { name: 'indigo', bg: 'linear-gradient(150deg, #4f8cff 0%, #2563eb 58%, #1e40af 100%)' },
  { name: 'teal', bg: 'linear-gradient(150deg, #2fd4c0 0%, #0ea5a0 58%, #0b7a70 100%)' },
  { name: 'berry', bg: 'linear-gradient(150deg, #ff5f9e 0%, #e01a6a 58%, #a3143f 100%)' },
  { name: 'plum', bg: 'linear-gradient(150deg, #b06bff 0%, #7c3aed 58%, #5b21b6 100%)' },
  { name: 'forest', bg: 'linear-gradient(150deg, #34d399 0%, #16a34a 58%, #166534 100%)' },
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
