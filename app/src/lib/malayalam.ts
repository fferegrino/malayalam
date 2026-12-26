// The analysis engine is shared with the website: it lives at the repo root
// (../malayalam.js) and is imported here unchanged, so web, iOS and Android
// all transliterate the same way. These types describe what it returns.

export type Romanized = { iso: string; casual: string; ipa: string; es: string };

export type PartKind = 'consonant' | 'vowel' | 'vsign' | 'virama' | 'chillu' | 'mod' | 'reph' | 'zwj' | 'zwnj' | 'other';

export type DescribedPart = {
  ch: string;
  code: string;
  kind: PartKind;
  display: string;
  label: string;
  role: string;
  sound: string;
  hint: string;
  hintEs: string;
  es?: string;
};

export type Akshara = Romanized & {
  type: 'akshara';
  text: string;
  notes: string[];
  steps: string[];
  described: DescribedPart[];
  tips: { en: string[]; es: string[] };
};

export type Word = Romanized & { type: 'word'; text: string; syllables: string; aksharas: Akshara[] };
export type Item = Word | { type: 'digit'; text: string; value: number } | { type: 'other'; text: string };
export type Analysis = Romanized & { items: Item[] };

// [char, iso, ipa, casual, hint, group]
export type ConsonantRow = [string, string, string, string, string, string];
// [independent, sign, iso, ipa, casual, hint, signPosition]
export type VowelRow = [string, string | null, string, string, string, string, string | null];
export type LatinValue = string | string[] | { v: string; s: string } | { m: string };

type Engine = {
  analyze(text: string): Analysis;
  fromLatin(text: string): string;
  LATIN_GROUPS: [string, [string, LatinValue, string?][]][];
  CONSONANT_ROWS: ConsonantRow[];
  VOWEL_ROWS: VowelRow[];
  CONSONANTS: Record<string, { ch: string; iso: string; ipa: string; casual: string; hint: string; group: string; es: string; hintEs: string }>;
  CHILLUS: Record<string, { ch: string; base: string; iso: string; ipa: string; casual: string; es: string }>;
  MODIFIERS: Record<string, { iso: string; ipa: string; casual: string; name: string; hint: string }>;
  VIRAMA: string;
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const M: Engine = require('../../../malayalam.js');

export default M;
