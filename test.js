// Engine checks: `node test.js`. Runs in CI before every deploy.
const assert = require('assert');
const M = require('./malayalam.js');

const r = M.analyze('ക്ലിന്റ്');
assert.deepStrictEqual([r.iso, r.casual, r.ipa], ['klinṟŭ', 'klint(u)', 'klintɨ']);

// Manglish keyboard: Latin → Malayalam
const latin = {
  malayaaLam: 'മലയാളം', namaskaaram: 'നമസ്കാരം', njaan: 'ഞാൻ', 'ente pEr_': 'എന്റെ പേര്',
  kEraLam: 'കേരളം', kOzhikkOT: 'കോഴിക്കോട്', Tikkatt: 'ടിക്കറ്റ്', lakshmi: 'ലക്ഷ്മി',
  krismas: 'ക്രിസ്മസ്', nandi: 'നന്ദി', 'sukhamaaNO?': 'സുഖമാണോ?', klint: 'ക്ലിന്റ്',
  njangaL: 'ഞങ്ങൾ', manja: 'മഞ്ഞ', avar: 'അവർ', karmmam: 'കർമ്മം', achchhan: 'അച്ഛൻ',
  pooccha: 'പൂച്ച', patthu: 'പത്തു', kuTTi: 'കുട്ടി', kai: 'കൈ', Sari: 'ശരി',
  'kR^shNan': 'കൃഷ്ണൻ', duHkham: 'ദുഃഖം', 'sam~bhavam': 'സംഭവം', 'kaNN_': 'കണ്ണ്',
};
for (const [k, v] of Object.entries(latin)) assert.strictEqual(M.fromLatin(k), v, `fromLatin(${k})`);

// Dictionary: the YAML flow parser and the build step
const B = require('./dictionary/build.js');
assert.deepStrictEqual(B.parseFlow(`[[a, 'b, c', "d\\"e", one's], []]`), [['a', 'b, c', 'd"e', "one's"], []]);
const built = B.build(B.parse('- head: bank-1\n  senses:\n    - pos: noun\n      en: [[shore]]\n      ml: [[ദു:ഖം, ദു:ഖം, തീരം], []]\n'));
assert.deepStrictEqual(built, [['bank', [['noun', [['shore']], [['ദുഃഖം', 'തീരം']]]]]]);

// Dictionary search over the real data
const D = require('./dictionary.js').createDictionary(require('./dictionary/ekkurup.json'));
const heads = (q) => D.search(q, 8).map((e) => `${e.head}:${e.match}`);
assert.strictEqual(heads('Water')[0], 'water:exact');
assert.ok(D.search('water')[0].senses[0].ml[0].includes('വെള്ളം'));
assert.ok(heads('joyful').includes('happy:synonym'));
assert.deepStrictEqual(heads('thank').slice(0, 2), ['thank:exact', 'thanks:prefix']);
assert.deepStrictEqual(D.search('xyzzy'), []);

console.log('ok');
