import { useEffect, useState } from 'react';

// The English → Malayalam dictionary is shared with the website like the
// engine: search logic in ../dictionary.js, data in ../dictionary/ekkurup.json.
// The data is ~10 MB, so it loads on first use, not at startup (on web this
// becomes a separate chunk).

export type Sense = { pos: string; en: string[][]; ml: string[][] };
export type Entry = { id: number; head: string; senses: Sense[]; match: 'exact' | 'prefix' | 'synonym' | 'phrase' };
export type Dictionary = {
  search(query: string, limit?: number): Entry[];
  size: number;
  source: string;
  licence: string;
  url: string;
};

let loading: Promise<Dictionary> | null = null;

export function loadDictionary(): Promise<Dictionary> {
  if (!loading) {
    loading = import('./dictionary-data').then((mod) => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { createDictionary } = require('../../../dictionary.js');
      return createDictionary(mod.default) as Dictionary;
    });
    loading.catch((e) => { console.error('Dictionary failed to load', e); loading = null; });
  }
  return loading;
}

export function useDictionary(): { dict: Dictionary | null; error: boolean } {
  const [dict, setDict] = useState<Dictionary | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    loadDictionary().then((d) => live && setDict(d), () => live && setError(true));
    return () => { live = false; };
  }, []);
  return { dict, error };
}
