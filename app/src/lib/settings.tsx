import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

// Shared app state, persisted with the same keys the website uses in localStorage
// (on web AsyncStorage is backed by localStorage).
export type Lang = 'en' | 'es';

type Settings = {
  ready: boolean;
  lang: Lang;
  setLang(l: Lang): void;
  text: string;
  setText(t: string): void;
};

const Ctx = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>('en');
  const [text, setTextState] = useState('ക്ലിന്റ്');

  useEffect(() => {
    AsyncStorage.multiGet(['ml-lang', 'ml-text'])
      .then((pairs) => {
        const m = Object.fromEntries(pairs);
        if (m['ml-lang'] === 'es') setLangState('es');
        if (m['ml-text'] != null) setTextState(m['ml-text']);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const setLang = (l: Lang) => { setLangState(l); AsyncStorage.setItem('ml-lang', l).catch(() => {}); };
  const setText = (t: string) => { setTextState(t); AsyncStorage.setItem('ml-text', t).catch(() => {}); };

  return <Ctx.Provider value={{ ready, lang, setLang, text, setText }}>{children}</Ctx.Provider>;
}

export function useSettings(): Settings {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSettings outside SettingsProvider');
  return s;
}

// The main respelling and part hint for the chosen guide language (index.html say() / hintOf()).
export const say = (lang: Lang, o: { es?: string; casual?: string }) => (lang === 'es' ? o.es : o.casual) || '—';
export const hintOf = (lang: Lang, d: { hint: string; hintEs: string }) => (lang === 'es' ? d.hintEs : d.hint);
