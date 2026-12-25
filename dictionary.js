/*
 * English → Malayalam dictionary search over the E.K. Kurup corpus
 * (dictionary/ekkurup.json, built by dictionary/build.js; CC BY-SA 4.0).
 *
 * Pure JS, no DOM, like malayalam.js: window.MalayalamDictionary in the
 * browser, module.exports in Node and React Native. The data is passed in, so
 * each platform can load the large JSON file lazily in its own way.
 */
(function (global) {
  'use strict';

  const norm = (s) => String(s).toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim();

  // data: { entries: [[head, [[pos, en, ml], ...]], ...] }
  function createDictionary(data) {
    const entries = data.entries.map(([head, senses], id) => ({
      id,
      head,
      key: norm(head),
      senses: senses.map(([pos, en, ml]) => ({ pos, en, ml })),
    }));

    const byHead = new Map();
    entries.forEach((e) => {
      if (!byHead.has(e.key)) byHead.set(e.key, []);
      byHead.get(e.key).push(e);
    });
    const sorted = [...entries].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.id - b.id));

    // English synonym → entries listing it ("joyful" → happy), closest first:
    // a word early in an entry's first synonym group is a near-equivalent, one
    // deep in a later group is only loosely related. Built on first use.
    let bySynonym = null;
    function synonymIndex() {
      if (bySynonym) return bySynonym;
      const hits = new Map();
      entries.forEach((e) => {
        const seen = new Set();
        e.senses.forEach((s, si) => s.en.forEach((g, gi) => g.forEach((w, wi) => {
          const k = norm(w);
          if (k === e.key || seen.has(k)) return;
          seen.add(k);
          if (!hits.has(k)) hits.set(k, []);
          hits.get(k).push({ e, score: si * 1000 + gi * 100 + wi });
        })));
      });
      bySynonym = new Map();
      hits.forEach((list, k) => bySynonym.set(k, list.sort((a, b) => a.score - b.score || a.e.id - b.e.id).map((h) => h.e)));
      return bySynonym;
    }

    function lowerBound(q) {
      let lo = 0, hi = sorted.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid].key < q) lo = mid + 1; else hi = mid;
      }
      return lo;
    }

    // Results in order: exact headword, a few headwords starting with it
    // (thank → thanks, thankful), entries that list it as a synonym, more
    // prefix matches, then phrases containing it as a word.
    // Each result is an entry plus `match`: 'exact' | 'prefix' | 'synonym' | 'phrase'.
    function search(query, limit) {
      limit = limit || 30;
      const q = norm(query);
      if (!q) return [];
      const out = [];
      const seen = new Set();
      const push = (e, match) => {
        if (out.length >= limit || seen.has(e.id)) return;
        seen.add(e.id);
        out.push(Object.assign({ match }, e));
      };

      (byHead.get(q) || []).forEach((e) => push(e, 'exact'));

      const prefix = [];
      for (let i = lowerBound(q); i < sorted.length && sorted[i].key.startsWith(q); i++) prefix.push(sorted[i]);
      prefix.sort((a, b) => a.key.length - b.key.length || a.id - b.id);
      prefix.slice(0, 5).forEach((e) => push(e, 'prefix'));
      (synonymIndex().get(q) || []).slice(0, 10).forEach((e) => push(e, 'synonym'));
      prefix.slice(5).forEach((e) => push(e, 'prefix'));

      if (out.length < limit && q.length > 1) {
        const word = new RegExp('(^|[ -])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[ -])');
        for (const e of entries) {
          if (out.length >= limit) break;
          if (word.test(e.key)) push(e, 'phrase');
        }
      }
      return out;
    }

    return { search, size: entries.length, source: data.source, licence: data.licence, url: data.url };
  }

  const api = { createDictionary };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.MalayalamDictionary = api;
})(typeof window !== 'undefined' ? window : globalThis);
