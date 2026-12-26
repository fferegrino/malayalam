import { useColorScheme } from 'react-native';

// Same palette as the website (index.html :root and its dark-mode override).
const light = {
  bg: '#faf8f4', panel: '#ffffff', ink: '#1f1d1a', muted: '#6b665e', line: '#e6e1d8',
  accent: '#0f7b6c', accentSoft: '#e3f2ef',
  consonant: '#2b6cb0', vsign: '#b7461f', virama: '#7b4bb7', mod: '#8a6d00', chillu: '#0f7b6c',
  // Cycled per syllable (akshara) so the eye can see where each one starts and ends.
  syllables: ['#b3261e', '#1565c0', '#2e7d32', '#8a4baf'],
};
const dark: typeof light = {
  bg: '#161513', panel: '#201f1c', ink: '#ece8e1', muted: '#a39d93', line: '#34312c',
  accent: '#4fc1ae', accentSoft: '#1d3530',
  consonant: '#7fb2ef', vsign: '#f08a63', virama: '#b994ec', mod: '#e0c35a', chillu: '#4fc1ae',
  syllables: ['#ff8a80', '#82b1ff', '#81c784', '#ce93d8'],
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export function kindColor(c: Colors, kind: string): string {
  switch (kind) {
    case 'consonant': case 'vowel': return c.consonant;
    case 'vsign': return c.vsign;
    case 'virama': return c.virama;
    case 'mod': return c.mod;
    case 'chillu': return c.chillu;
    default: return c.muted;
  }
}

export function syllableColor(c: Colors, i: number): string {
  return c.syllables[i % c.syllables.length];
}

// Loaded in the root layout via @expo-google-fonts, so every platform renders
// Malayalam with the same shapes.
export const ML_FONT = 'NotoSansMalayalam_400Regular';
export const ML_FONT_BOLD = 'NotoSansMalayalam_700Bold';
