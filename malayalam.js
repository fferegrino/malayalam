/*
 * Malayalam text analyzer: splits text into aksharas (written syllables),
 * decomposes each into its Unicode parts, and produces ISO 15919
 * transliteration, a casual "Manglish" romanization and approximate IPA.
 *
 * Works in the browser (window.Malayalam) and in Node (module.exports).
 */
(function (global) {
  'use strict';

  const VIRAMA = '്';
  const ZWJ = '‍';
  const ZWNJ = '‌';
  const DOT_REPH = 'ൎ';
  const DOTTED = ''; // browsers draw their own dotted circle under a lone mark

  // [char, iso, ipa, casual, hint, group]
  const CONSONANT_ROWS = [
    ['ക', 'k', 'k', 'k', 'k as in “skin” — no puff of air', 'velar'],
    ['ഖ', 'kh', 'kʰ', 'kh', 'aspirated k — k with a puff of air', 'velar'],
    ['ഗ', 'g', 'ɡ', 'g', 'g as in “go”', 'velar'],
    ['ഘ', 'gh', 'ɡʱ', 'gh', 'breathy g — “g” followed by a breath', 'velar'],
    ['ങ', 'ṅ', 'ŋ', 'ng', 'ng as in “sing”', 'velar'],
    ['ച', 'c', 't͡ʃ', 'ch', 'ch as in “church”, no puff of air', 'palatal'],
    ['ഛ', 'ch', 't͡ʃʰ', 'chh', 'aspirated ch', 'palatal'],
    ['ജ', 'j', 'd͡ʒ', 'j', 'j as in “jam”', 'palatal'],
    ['ഝ', 'jh', 'd͡ʒʱ', 'jh', 'breathy j', 'palatal'],
    ['ഞ', 'ñ', 'ɲ', 'nj', 'ny as in “canyon” (Spanish ñ)', 'palatal'],
    ['ട', 'ṭ', 'ʈ', 't', 'hard t with the tongue tip curled back (retroflex)', 'retroflex'],
    ['ഠ', 'ṭh', 'ʈʰ', 'th', 'retroflex t with a puff of air', 'retroflex'],
    ['ഡ', 'ḍ', 'ɖ', 'd', 'd with the tongue curled back (retroflex)', 'retroflex'],
    ['ഢ', 'ḍh', 'ɖʱ', 'dh', 'breathy retroflex d', 'retroflex'],
    ['ണ', 'ṇ', 'ɳ', 'n', 'n with the tongue curled back (retroflex)', 'retroflex'],
    ['ത', 't', 't̪', 'th', 'soft t with the tongue against the teeth (like Spanish or French t)', 'dental'],
    ['ഥ', 'th', 't̪ʰ', 'th', 'dental t with a puff of air', 'dental'],
    ['ദ', 'd', 'd̪', 'd', 'd with the tongue against the teeth (like Spanish d in “dos”)', 'dental'],
    ['ധ', 'dh', 'd̪ʱ', 'dh', 'breathy dental d', 'dental'],
    ['ന', 'n', 'n', 'n', 'n — dental at the start of a word, English-like elsewhere', 'dental'],
    ['പ', 'p', 'p', 'p', 'p as in “spin” — no puff of air', 'labial'],
    ['ഫ', 'ph', 'pʰ', 'ph', 'aspirated p; usually f in English loanwords', 'labial'],
    ['ബ', 'b', 'b', 'b', 'b as in “bat”', 'labial'],
    ['ഭ', 'bh', 'bʱ', 'bh', 'breathy b', 'labial'],
    ['മ', 'm', 'm', 'm', 'm as in “man”', 'labial'],
    ['യ', 'y', 'j', 'y', 'y as in “yes”', 'approximant'],
    ['ര', 'r', 'ɾ', 'r', 'tapped r — like the tt in American “butter” or the r in Spanish “pero”', 'approximant'],
    ['ല', 'l', 'l', 'l', 'l as in “leaf”', 'approximant'],
    ['വ', 'v', 'ʋ', 'v', 'between v and w', 'approximant'],
    ['ശ', 'ś', 'ʃ', 'sh', 'sh as in “ship”', 'sibilant'],
    ['ഷ', 'ṣ', 'ʂ', 'sh', 'sh with the tongue curled back', 'sibilant'],
    ['സ', 's', 's', 's', 's as in “sun”', 'sibilant'],
    ['ഹ', 'h', 'ɦ', 'h', 'h, slightly voiced', 'sibilant'],
    ['ള', 'ḷ', 'ɭ', 'l', 'l with the tongue curled back (retroflex)', 'dravidian'],
    ['ഴ', 'ḻ', 'ɻ', 'zh', 'the famous Malayalam “zh”: tongue curled far back, like a retroflex American r (Kozhikode, Alappuzha)', 'dravidian'],
    ['റ', 'ṟ', 'r', 'r', 'trilled (rolled) r; doubled as റ്റ it sounds like a hard “tt”', 'dravidian'],
    ['ഩ', 'ṉ', 'n', 'n', 'archaic alveolar n (rarely used today)', 'archaic'],
    ['ഺ', 'ṯ', 't', 't', 'archaic alveolar t (rarely used today)', 'archaic'],
  ];

  // [independent, sign, iso, ipa, casual, hint, signPosition]
  const VOWEL_ROWS = [
    ['അ', null, 'a', 'a', 'a', 'short a, like the u in “but”', null],
    ['ആ', 'ാ', 'ā', 'aː', 'aa', 'long a as in “father”', 'right'],
    ['ഇ', 'ി', 'i', 'i', 'i', 'short i as in “sit”', 'right'],
    ['ഈ', 'ീ', 'ī', 'iː', 'ee', 'long ee as in “see”', 'right'],
    ['ഉ', 'ു', 'u', 'u', 'u', 'short u as in “put”', 'below'],
    ['ഊ', 'ൂ', 'ū', 'uː', 'oo', 'long oo as in “food”', 'below'],
    ['ഋ', 'ൃ', 'r̥', 'ɾɨ', 'ru', 'vocalic r, said “ru” (Sanskrit words)', 'below'],
    ['ൠ', 'ൄ', 'r̥̄', 'ɾɨː', 'roo', 'long vocalic r (very rare)', 'below'],
    ['ഌ', 'ൢ', 'l̥', 'lɨ', 'lu', 'vocalic l (archaic)', 'below'],
    ['ൡ', 'ൣ', 'l̥̄', 'lɨː', 'loo', 'long vocalic l (archaic)', 'below'],
    ['എ', 'െ', 'e', 'e', 'e', 'short e as in “bet”', 'left'],
    ['ഏ', 'േ', 'ē', 'eː', 'e', 'long e, like “ay” in “say” without the glide', 'left'],
    ['ഐ', 'ൈ', 'ai', 'ai̯', 'ai', 'ai as in “aisle”', 'left'],
    ['ഒ', 'ൊ', 'o', 'o', 'o', 'short o', 'split'],
    ['ഓ', 'ോ', 'ō', 'oː', 'o', 'long o as in “go”', 'split'],
    ['ഔ', 'ൌ', 'au', 'au̯', 'au', 'ow as in “cow”', 'split'],
  ];

  const SPLIT_PARTS = { 'ൊ': ['െ', 'ാ'], 'ോ': ['േ', 'ാ'], 'ൌ': ['െ', 'ൗ'] };

  const CHILLU_BASE = {
    'ൺ': 'ണ', 'ൻ': 'ന', 'ർ': 'ര', 'ൽ': 'ല', 'ൾ': 'ള', 'ൿ': 'ക',
    'ൔ': 'മ', 'ൕ': 'യ', 'ൖ': 'ഴ',
  };

  const MODIFIERS = {
    'ം': { iso: 'ṁ', ipa: 'm', casual: 'm', name: 'anusvara', hint: 'adds an “m” sound after the syllable — very common at the end of words (മലയാളം = malayāḷam)' },
    'ഀ': { iso: 'ṁ', ipa: 'm', casual: 'm', name: 'combining anusvara above', hint: 'archaic form of the anusvara: adds an “m” sound' },
    'ഃ': { iso: 'ḥ', ipa: 'h', casual: 'h', name: 'visarga', hint: 'a breathy “h” after the vowel (mostly in Sanskrit words, e.g. ദുഃഖം duḥkham)' },
    'ഁ': { iso: 'm̐', ipa: '̃', casual: 'n', name: 'chandrabindu', hint: 'nasalizes the vowel (rare)' },
  };

  const DIGITS = '൦൧൨൩൪൫൬൭൮൯';

  const CONSONANTS = {};
  CONSONANT_ROWS.forEach(([ch, iso, ipa, casual, hint, group]) => {
    CONSONANTS[ch] = { ch, iso, ipa, casual, hint, group };
  });

  const VOWELS = {};
  const VOWEL_SIGNS = {};
  VOWEL_ROWS.forEach(([ch, sign, iso, ipa, casual, hint, pos]) => {
    VOWELS[ch] = { ch, sign, iso, ipa, casual, hint };
    if (sign) VOWEL_SIGNS[sign] = { ch: sign, vowel: ch, iso, ipa, casual, hint, pos };
  });
  VOWEL_SIGNS['ൗ'] = {
    ch: 'ൗ', vowel: 'ഔ', iso: 'au', ipa: 'au̯', casual: 'au', pos: 'right',
    hint: 'au length mark — the modern way to write the au sign (കൗ = kau)',
  };

  // Spanish guide: [respelling a Spanish speaker reads naturally, hint]
  const ES = {
    'ക': ['k', 'k como en “casa”, sin soplo de aire'],
    'ഖ': ['kh', 'k aspirada: “k” seguida de un soplo de aire'],
    'ഗ': ['g', 'g siempre fuerte, como en “gato” (también ante e/i: “gue”, “gui”)'],
    'ഘ': ['gh', 'g con un soplo de aire (g aspirada)'],
    'ങ': ['ng', 'la n de “tengo” o “banco” (nasal velar), sin pronunciar la g'],
    'ച': ['ch', 'ch como en “chico”'],
    'ഛ': ['chh', 'ch con un soplo de aire'],
    'ജ': ['dy', 'como la “y” enfática de “¡yo!” o la j inglesa de “jam”'],
    'ഝ': ['dyh', 'la anterior (dy) con un soplo de aire'],
    'ഞ': ['ñ', 'ñ como en “niño”'],
    'ട': ['ṭ', 't con la punta de la lengua doblada hacia atrás (retrofleja); se parece a la t inglesa'],
    'ഠ': ['ṭh', 't retrofleja con un soplo de aire'],
    'ഡ': ['ḍ', 'd retrofleja (lengua doblada hacia atrás), siempre fuerte, nunca suave como en “cada”'],
    'ഢ': ['ḍh', 'd retrofleja con un soplo de aire'],
    'ണ': ['ṇ', 'n retrofleja: lengua doblada hacia atrás'],
    'ത': ['t', 't dental, exactamente como la t española de “tomate”'],
    'ഥ': ['th', 't dental con un soplo de aire (no es la “z” de España)'],
    'ദ': ['d', 'd dental como en “dedo” al inicio de palabra: siempre fuerte, nunca suave'],
    'ധ': ['dh', 'd dental con un soplo de aire'],
    'ന': ['n', 'n como en español'],
    'പ': ['p', 'p como en “papá”'],
    'ഫ': ['ph', 'p con un soplo de aire; en palabras inglesas suena como f'],
    'ബ': ['b', 'b fuerte como en “bomba”, nunca suave como en “haba”'],
    'ഭ': ['bh', 'b con un soplo de aire'],
    'മ': ['m', 'm como en español'],
    'യ': ['y', 'y suave como en “ya” o la i de “hielo”'],
    'ര': ['r', 'r simple como en “pero” — nunca vibrante, ni siquiera al inicio de palabra'],
    'ല': ['l', 'l como en español'],
    'വ': ['v', 'entre una v labiodental (labio inferior con los dientes) y la u de “hueso”; no es la b española'],
    'ശ': ['sh', 'sh como el “shh” para pedir silencio'],
    'ഷ': ['ṣh', 'sh con la lengua doblada hacia atrás'],
    'സ': ['s', 's como en español'],
    'ഹ': ['h', 'h que SÍ se pronuncia: aspiración suave, como la j del Caribe o de Andalucía'],
    'ള': ['ḷ', 'l retrofleja: lengua doblada hacia atrás'],
    'ഴ': ['zh', 'sonido típico del malayalam: lengua muy doblada hacia atrás, entre una r inglesa y una l; no existe en español (Kozhikode, Alappuzha)'],
    'റ': ['rr', 'r vibrante como en “perro”; doble (റ്റ) suena como una “tt” fuerte'],
    'ഩ': ['n', 'n alveolar arcaica (casi no se usa)'],
    'ഺ': ['t', 't alveolar arcaica (casi no se usa)'],
    // vowels (independent letters; their signs share the entry)
    'അ': ['a', 'a corta, un poco más cerrada que la española'],
    'ആ': ['aa', 'a larga: “aa” (la duración cambia el significado)'],
    'ഇ': ['i', 'i corta'],
    'ഈ': ['ii', 'i larga: “ii”'],
    'ഉ': ['u', 'u corta'],
    'ഊ': ['uu', 'u larga: “uu”'],
    'ഋ': ['ru', 'se lee “ru” con r simple'],
    'ൠ': ['ruu', '“ruu” (muy raro)'],
    'ഌ': ['lu', '“lu” (arcaico)'],
    'ൡ': ['luu', '“luu” (arcaico)'],
    'എ': ['e', 'e corta como en “mesa”'],
    'ഏ': ['ee', 'e larga: “ee”'],
    'ഐ': ['ai', 'ai como en “aire”'],
    'ഒ': ['o', 'o corta'],
    'ഓ': ['oo', 'o larga: “oo”'],
    'ഔ': ['au', 'au como en “aula”'],
    // modifiers
    'ം': ['m', 'añade una m al final de la sílaba (മലയാളം = malayaaḷam)'],
    'ഀ': ['m', 'forma antigua del anusvara: añade una m'],
    'ഃ': ['h', 'una aspiración breve después de la vocal'],
    'ഁ': ['n', 'nasaliza la vocal (raro)'],
  };
  const esOf = (c) => (ES[c] || [])[0];
  const esHintOf = (c) => (ES[c] || [])[1];
  Object.values(CONSONANTS).forEach((o) => { o.es = esOf(o.ch); o.hintEs = esHintOf(o.ch); });
  Object.values(VOWELS).forEach((o) => { o.es = esOf(o.ch); o.hintEs = esHintOf(o.ch); });
  Object.values(VOWEL_SIGNS).forEach((o) => { o.es = esOf(o.vowel); o.hintEs = esHintOf(o.vowel); });
  Object.entries(MODIFIERS).forEach(([c, o]) => { o.es = esOf(c); o.hintEs = esHintOf(c); });

  const CHILLUS = {};
  Object.entries(CHILLU_BASE).forEach(([ch, base]) => {
    const b = CONSONANTS[base];
    CHILLUS[ch] = { ch, base, iso: b.iso, ipa: b.ipa, casual: b.casual, es: b.es };
  });

  const isConsonant = (c) => c in CONSONANTS;
  const isVowelSign = (c) => c in VOWEL_SIGNS;
  const isVowel = (c) => c in VOWELS;
  const isChillu = (c) => c in CHILLUS;
  const isModifier = (c) => c in MODIFIERS;
  const isDigit = (c) => DIGITS.includes(c);
  const isMalayalam = (c) => (c >= 'ഀ' && c <= 'ൿ');

  const POSITION_NOTE = {
    left: 'is written to the LEFT of the consonant, even though it is typed and pronounced after it',
    right: 'is written to the right of the consonant',
    below: 'attaches to the bottom/right of the consonant',
  };

  function splitNote(sign) {
    const [a, b] = SPLIT_PARTS[sign];
    return `wraps around the consonant: ${DOTTED}${sign} = ${DOTTED}${a} on the left + ${DOTTED}${b} on the right`;
  }

  function hex(c) {
    return 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
  }

  // ---------------------------------------------------------------------
  // Tokenizing: text → tokens (aksharas and non-Malayalam runs)
  // ---------------------------------------------------------------------

  function part(ch, kind, extra) {
    return Object.assign({ ch, kind, code: hex(ch) }, extra || {});
  }

  function parseAkshara(chars, i) {
    const cl = {
      parts: [], consonants: [], vsigns: [], mods: [],
      vowel: null, chillu: null, dead: false, explicitVirama: false,
      oldChillu: false, reph: false, samvruthokaram: false, orphan: false,
    };
    const start = i;
    let c = chars[i];

    if (c === DOT_REPH && isConsonant(chars[i + 1])) {
      cl.reph = true;
      cl.parts.push(part(c, 'reph'));
      i++;
      c = chars[i];
    }

    if (isConsonant(c)) {
      cl.consonants.push(c);
      cl.parts.push(part(c, 'consonant', { info: CONSONANTS[c] }));
      i++;
      while (chars[i] === VIRAMA) {
        const next = chars[i + 1];
        if (next === ZWJ) { // old-style chillu: C + virama + ZWJ
          cl.parts.push(part(VIRAMA, 'virama'), part(ZWJ, 'zwj'));
          cl.oldChillu = true;
          const last = CONSONANTS[cl.consonants[cl.consonants.length - 1]];
          cl.chillu = { base: last.ch, iso: last.iso, ipa: last.ipa, casual: last.casual, es: last.es };
          i += 2;
          return finish();
        }
        if (next === ZWNJ) { // visible virama, no ligature
          cl.parts.push(part(VIRAMA, 'virama'), part(ZWNJ, 'zwnj'));
          cl.dead = true;
          cl.explicitVirama = true;
          i += 2;
          return finish();
        }
        if (isConsonant(next)) {
          cl.parts.push(part(VIRAMA, 'virama'), part(next, 'consonant', { info: CONSONANTS[next] }));
          cl.consonants.push(next);
          i += 2;
          continue;
        }
        cl.parts.push(part(VIRAMA, 'virama'));
        cl.dead = true;
        i++;
        return finish();
      }
      // vowel signs (normally one; allow two for un-normalized input)
      while (isVowelSign(chars[i]) && cl.vsigns.length < 2) {
        cl.vsigns.push(chars[i]);
        cl.parts.push(part(chars[i], 'vsign', { info: VOWEL_SIGNS[chars[i]] }));
        i++;
      }
      // old spelling of the half-u: ു + ്
      if (cl.vsigns.length === 1 && cl.vsigns[0] === 'ു' && chars[i] === VIRAMA) {
        cl.parts.push(part(VIRAMA, 'virama'));
        cl.samvruthokaram = true;
        i++;
      }
    } else if (isVowel(c)) {
      cl.vowel = VOWELS[c];
      cl.parts.push(part(c, 'vowel', { info: VOWELS[c] }));
      i++;
    } else if (isChillu(c)) {
      cl.chillu = CHILLUS[c];
      cl.parts.push(part(c, 'chillu', { info: CHILLUS[c] }));
      i++;
      return finish();
    } else {
      // orphan mark or other Malayalam sign
      cl.orphan = true;
      const kind = isVowelSign(c) ? 'vsign' : c === VIRAMA ? 'virama' : isModifier(c) ? 'mod' : 'other';
      cl.parts.push(part(c, kind, { info: VOWEL_SIGNS[c] || MODIFIERS[c] }));
      i++;
      return finish();
    }

    while (isModifier(chars[i])) {
      cl.mods.push(chars[i]);
      cl.parts.push(part(chars[i], 'mod', { info: MODIFIERS[chars[i]] }));
      i++;
    }
    return finish();

    function finish() {
      cl.text = chars.slice(start, i).join('');
      return [cl, i];
    }
  }

  function tokenize(text) {
    const chars = Array.from(text.normalize('NFC'));
    const tokens = [];
    let i = 0;
    while (i < chars.length) {
      const c = chars[i];
      if (isDigit(c)) {
        tokens.push({ type: 'digit', text: c, value: DIGITS.indexOf(c) });
        i++;
      } else if (isMalayalam(c)) {
        const [cl, next] = parseAkshara(chars, i);
        cl.type = 'akshara';
        tokens.push(cl);
        i = next;
      } else {
        let j = i;
        while (j < chars.length && !isMalayalam(chars[j])) j++;
        tokens.push({ type: 'other', text: chars.slice(i, j).join('') });
        i = j;
      }
    }
    return tokens;
  }

  // ---------------------------------------------------------------------
  // Romanization
  // ---------------------------------------------------------------------

  function doubleCasual(x) {
    return x.length === 1 ? x + x : x[0] + x;
  }

  const KEYS = ['iso', 'casual', 'ipa', 'es'];
  const empty = () => ({ iso: '', casual: '', ipa: '', es: '' });
  const add = (acc, o) => { KEYS.forEach((k) => { acc[k] += (o && o[k]) || ''; }); return acc; };

  // Consonant pairs whose sound is not just the sum of their parts
  const SPECIAL_PAIRS = {
    'നറ': { iso: 'nṟ', casual: 'nt', ipa: 'nt', es: 'nt' },
    'ററ': { iso: 'ṟṟ', casual: 'tt', ipa: 'tt', es: 'tt' },
    'കഷ': { iso: 'kṣ', casual: 'ksh', ipa: 'kʂ', es: 'kṣh' },
    'ങങ': { iso: 'ṅṅ', casual: 'ng', ipa: 'ŋŋ', es: 'ng' },
    'ഞഞ': { iso: 'ññ', casual: 'nj', ipa: 'ɲɲ', es: 'ññ' },
  };

  function romanizeConsonants(cons, ctx) {
    const acc = empty();
    for (let k = 0; k < cons.length; k++) {
      const a = cons[k], b = cons[k + 1];
      const A = CONSONANTS[a];
      const special = b && SPECIAL_PAIRS[a + b];
      if (special) {
        add(acc, special); k++;
      } else if (a === b) {
        add(acc, { iso: A.iso + A.iso, casual: doubleCasual(A.casual), ipa: A.ipa + A.ipa, es: doubleCasual(A.es) }); k++;
      } else {
        add(acc, { iso: A.iso, casual: A.casual, es: A.es,
          ipa: (a === 'ന' && k === 0 && ctx.wordInitial) ? 'n̪' : A.ipa });
      }
    }
    return acc;
  }

  function romanizeAkshara(cl, ctx) {
    ctx = ctx || {};
    const acc = empty();
    if (cl.orphan) return add(acc, cl.parts[0].info);
    if (cl.reph) add(acc, { iso: 'r', casual: 'r', ipa: 'ɾ', es: 'r' });

    if (cl.vowel) {
      add(acc, cl.vowel);
    } else if (cl.consonants.length && cl.oldChillu) {
      const lead = cl.consonants.slice(0, -1);
      if (lead.length) add(acc, romanizeConsonants(lead, ctx));
      add(acc, cl.chillu);
    } else if (cl.chillu) {
      add(acc, cl.chillu);
    } else if (cl.consonants.length) {
      add(acc, romanizeConsonants(cl.consonants, ctx));
      let v = null;
      if (cl.dead) {
        if (ctx.wordFinal && !cl.explicitVirama) v = { iso: 'ŭ', casual: '(u)', ipa: 'ɨ', es: '(u)' };
      } else if (cl.samvruthokaram) {
        v = { iso: 'ŭ', casual: 'u', ipa: 'ɨ', es: 'u' };
      } else if (cl.vsigns.length) {
        v = cl.vsigns.length === 2 ? combineSigns(cl.vsigns) : VOWEL_SIGNS[cl.vsigns[0]];
      } else {
        v = { iso: 'a', casual: 'a', ipa: 'a', es: 'a' };
      }
      // Spanish spelling: keep g hard before e/i (gue, gui)
      if (v && /g$/.test(acc.es) && /^[ei]/.test(v.es)) acc.es += 'u';
      add(acc, v);
    }
    cl.mods.forEach((m) => add(acc, MODIFIERS[m]));
    return acc;
  }

  function combineSigns(signs) {
    const key = signs.join('');
    for (const [s, pair] of Object.entries(SPLIT_PARTS)) {
      if (pair.join('') === key) return VOWEL_SIGNS[s];
    }
    return signs.reduce((acc, s) => add(acc, VOWEL_SIGNS[s]), empty());
  }

  // ---------------------------------------------------------------------
  // Explanations for learners
  // ---------------------------------------------------------------------

  function conjunctNote(a, b) {
    const A = CONSONANTS[a], B = CONSONANTS[b];
    const pair = `${a}${VIRAMA}${b}`;
    if (a === 'ന' && b === 'റ') return `${pair} (nṟ) is a special pair: it is pronounced “nt” (tongue on the gum ridge), and many speakers say it closer to “nd”. Example: എന്റെ = ente, “my”.`;
    if (a === 'റ' && b === 'റ') return `${pair} (ṟṟ) is pronounced as a hard “tt” (like English t), not as an r. It is how English “t” is spelled in loanwords: ടിക്കറ്റ് = ticket.`;
    if (a === 'ക' && b === 'ഷ') return `${pair} (kṣ) is the “ksh” of ലക്ഷ്മി Lakshmi. It is often treated as a letter of its own.`;
    if (a === 'ജ' && b === 'ഞ') return `${pair} (jñ) is usually pronounced “gny” or “jny”, as in ജ്ഞാനം (jñānam, “knowledge”).`;
    if (a === b) return `${pair}: a doubled consonant — the virama ് kills the vowel of the first ${a}, so the ${A.casual} sound is held longer. Doubling is very common in Malayalam and changes meaning.`;
    if (b === 'യ') return `${a} + ് + യ: after a virama, യ shrinks into the ya-sign ്യ attached to the right of ${a} (sound: ${A.iso}y).`;
    if (b === 'ര') return `${a} + ് + ര: after a virama, ര becomes the ra-sign ്ര, drawn as a hook to the LEFT of ${a} (sound: ${A.iso}r).`;
    if (b === 'വ') return `${a} + ് + വ: after a virama, വ becomes the va-sign ്വ attached to ${a} (sound: ${A.iso}v).`;
    if (b === 'ല') return `${a} + ് + ല: ല is stacked under or fused with ${a} (sound: ${A.iso}l).`;
    return `${a} + ് + ${b}: the virama ് removes the inherent “a” of ${a}, so it fuses with ${b} into one cluster “${A.iso}${B.iso}”. Depending on the font this is drawn as a ligature or with a visible ്.`;
  }

  function explain(cl, ctx) {
    const notes = [];
    if (cl.orphan) {
      notes.push('This mark is not attached to a letter (it normally follows a consonant).');
      return notes;
    }
    if (cl.reph) notes.push('ൎ (dot reph) is an old way to write an “r” before a consonant.');
    for (let k = 0; k < cl.consonants.length - 1; k++) {
      notes.push(conjunctNote(cl.consonants[k], cl.consonants[k + 1]));
    }
    if (cl.consonants.length && !cl.vsigns.length && !cl.dead && !cl.chillu) {
      notes.push(`No vowel sign, so the consonant carries the inherent vowel “a”.`);
    }
    cl.vsigns.forEach((s) => {
      const info = VOWEL_SIGNS[s];
      const where = info.pos === 'split' ? splitNote(s) : POSITION_NOTE[info.pos];
      notes.push(`The vowel sign ${DOTTED}${s} (${info.iso}) ${where}. As a standalone letter this vowel is ${info.vowel}.`);
    });
    if (cl.dead) {
      if (cl.explicitVirama) {
        notes.push('A zero-width non-joiner keeps the virama visible instead of forming a conjunct.');
      } else if (ctx && ctx.wordFinal) {
        notes.push('A virama ് (chandrakkala) at the end of a word is not silent: it is read as a very short, unrounded “ŭ” (samvruthokaram), like the e in “the”. In English loanwords it is barely audible.');
      } else {
        notes.push('The virama ് removes the inherent “a”, leaving a bare consonant.');
      }
    }
    if (cl.samvruthokaram) notes.push('ു followed by ് is the old spelling of the short “ŭ” (samvruthokaram).');
    if (cl.chillu) {
      const base = cl.chillu.base;
      notes.push(cl.oldChillu
        ? `${base} + ് + ZWJ is the older encoding of a chillu: a “pure” ${cl.chillu.iso} with no vowel at all.`
        : `This is a chillu (ചില്ല്) — a special form of ${base} meaning a pure “${cl.chillu.iso}” with no vowel. Chillus appear at the end of words or before another consonant; unlike ${base}${VIRAMA} they add no “ŭ” sound.`);
    }
    cl.mods.forEach((m) => notes.push(`${DOTTED}${m} (${MODIFIERS[m].name}) ${MODIFIERS[m].hint}.`));
    return notes;
  }

  // Cumulative build-up: ക → ക് → ക്ല → ക്ലി
  function buildSteps(cl) {
    const steps = [];
    let acc = '';
    cl.parts.forEach((p) => {
      acc += p.ch;
      if (p.kind === 'zwj' || p.kind === 'zwnj') {
        steps[steps.length - 1] = acc;
      } else {
        steps.push(acc);
      }
    });
    return steps;
  }

  // ---------------------------------------------------------------------
  // Describe each part for display
  // ---------------------------------------------------------------------

  function describePart(p) {
    switch (p.kind) {
      case 'consonant':
        return { display: p.ch, label: `${p.info.iso}a`, role: 'consonant', sound: p.info.ipa, hint: `${p.info.group} consonant: ${p.info.hint}. On its own it carries an inherent “a”: ${p.info.iso}a.` };
      case 'vowel':
        return { display: p.ch, label: p.info.iso, role: 'independent vowel', sound: p.info.ipa, hint: `${p.info.hint}. Used at the start of a word; after a consonant it is written as ${p.info.sign ? DOTTED + p.info.sign : 'nothing (it is the inherent vowel)'}.` };
      case 'vsign':
        return { display: DOTTED + p.ch, label: p.info.iso, role: 'vowel sign', sound: p.info.ipa, hint: `${p.info.hint}. Sign form of ${p.info.vowel}.` };
      case 'virama':
        return { display: DOTTED + p.ch, label: '∅', role: 'virama', sound: '', hint: 'kills the inherent “a” of the consonant before it — that is what lets consonants join into clusters.' };
      case 'chillu':
        return { display: p.ch, label: p.info.iso, role: 'chillu', sound: p.info.ipa, hint: `vowel-less form of ${p.info.base}.` };
      case 'mod':
        return { display: DOTTED + p.ch, label: p.info.iso, role: p.info.name, sound: p.info.ipa, hint: p.info.hint };
      case 'reph':
        return { display: DOTTED + p.ch, label: 'r', role: 'dot reph', sound: 'ɾ', hint: 'old way of writing r before a consonant' };
      case 'zwj':
        return { display: '⁀', label: 'ZWJ', role: 'zero-width joiner', sound: '', hint: 'invisible; after a virama it asks for the chillu form' };
      case 'zwnj':
        return { display: '|', label: 'ZWNJ', role: 'zero-width non-joiner', sound: '', hint: 'invisible; prevents a conjunct so the ് stays visible' };
      default:
        return { display: p.ch, label: '?', role: 'other sign', sound: '', hint: '' };
    }
  }

  function hintEs(p) {
    switch (p.kind) {
      case 'consonant': return `${p.info.hintEs}. Sola lleva una “a” inherente: ${p.info.es}a.`;
      case 'vowel': case 'vsign': case 'mod': return p.info && p.info.hintEs;
      case 'chillu': return `${CONSONANTS[p.info.base].hintEs}, sin ninguna vocal detrás.`;
      case 'virama': return 'elimina la “a” inherente de la consonante anterior; así se juntan las consonantes.';
      default: return '';
    }
  }

  // Extra pronunciation tips for the tricky cases, per guide language
  function soundTips(cl, ctx) {
    const en = [], es = [];
    const cons = cl.consonants;
    for (let k = 0; k < cons.length - 1; k++) {
      const pair = cons[k] + cons[k + 1];
      if (pair === 'നറ') {
        en.push('ന്റ sounds like “nt” (tongue on the gum ridge); many speakers say it closer to “nd”.');
        es.push('ന്റ suena “nt” con la lengua en las encías (no en los dientes); muchos lo dicen casi como “nd”.');
      } else if (pair === 'ററ') {
        en.push('റ്റ is a hard “tt” like English t, not an r.');
        es.push('റ്റ no es una r: suena como una “tt” fuerte, parecida a la t inglesa (lengua en las encías).');
      } else if (cons[k] === cons[k + 1]) {
        en.push(`Doubled ${cons[k]}: hold the consonant longer, as in Italian “notte”.`);
        es.push(`${cons[k]} doble: mantén la consonante más tiempo, como en italiano “notte” o en “innato”. Cambia el significado.`);
      }
    }
    if (cl.dead && ctx.wordFinal && !cl.explicitVirama) {
      en.push('The final ് is a very short, unrounded “ŭ”, like the e in “the”.');
      es.push('El ് final se lee como una “u” muy corta y sin redondear los labios (como decir “u” sonriendo). En palabras inglesas casi no se oye.');
    }
    const vs = cl.vsigns[0] && VOWEL_SIGNS[cl.vsigns[0]];
    const v = cl.vowel || vs;
    if (v && ['ā', 'ī', 'ū', 'ē', 'ō'].includes(v.iso)) {
      es.push(`Vocal larga (${v.es}): dura el doble que en español. En malayalam la duración distingue palabras.`);
    }
    return { en, es };
  }

  // ---------------------------------------------------------------------
  // Top-level analysis
  // ---------------------------------------------------------------------

  function analyze(text) {
    const tokens = tokenize(text);
    // Group into words: consecutive aksharas/digits
    const items = [];
    let word = null;
    tokens.forEach((t) => {
      if (t.type === 'akshara') {
        if (!word) { word = { type: 'word', aksharas: [] }; items.push(word); }
        word.aksharas.push(t);
      } else {
        word = null;
        items.push(t);
      }
    });

    items.forEach((it) => {
      if (it.type !== 'word') return;
      const n = it.aksharas.length;
      it.aksharas.forEach((cl, idx) => {
        const ctx = { wordInitial: idx === 0, wordFinal: idx === n - 1 };
        Object.assign(cl, romanizeAkshara(cl, ctx));
        cl.notes = explain(cl, ctx);
        cl.steps = buildSteps(cl);
        cl.described = cl.parts.map((p) => Object.assign({ ch: p.ch, code: p.code, kind: p.kind, es: p.info && p.info.es, hintEs: hintEs(p) }, describePart(p)));
        cl.tips = soundTips(cl, ctx);
      });
      it.text = it.aksharas.map((a) => a.text).join('');
      it.iso = it.aksharas.map((a) => a.iso).join('');
      it.casual = it.aksharas.map((a) => a.casual).join('');
      it.ipa = it.aksharas.map((a) => a.ipa).join('');
      it.es = it.aksharas.map((a) => a.es).join('');
      it.syllables = it.aksharas.map((a) => a.text).join(' · ');
    });

    const join = (key) => items.map((it) => {
      if (it.type === 'word') return it[key];
      if (it.type === 'digit') return String(it.value);
      return it.text;
    }).join('');

    return {
      items,
      iso: join('iso'),
      casual: join('casual'),
      ipa: join('ipa'),
      es: join('es'),
    };
  }

  // ---------------------------------------------------------------------
  // Latin → Malayalam (a Mozhi-style phonetic keyboard)
  // ---------------------------------------------------------------------

  // [keys, value, label] — value is one consonant, an array (a cluster joined by
  // virama), or {v, s} for a vowel (independent letter, sign after a consonant).
  // Case matters: capitals mark long vowels and retroflex/special letters.
  const LATIN_GROUPS = [
    ['Vowels', [
      ['a', { v: 'അ', s: '' }], ['aa A', { v: 'ആ', s: 'ാ' }],
      ['i', { v: 'ഇ', s: 'ി' }], ['ii ee I', { v: 'ഈ', s: 'ീ' }],
      ['u', { v: 'ഉ', s: 'ു' }], ['uu oo U', { v: 'ഊ', s: 'ൂ' }],
      ['R^', { v: 'ഋ', s: 'ൃ' }],
      ['e', { v: 'എ', s: 'െ' }], ['E', { v: 'ഏ', s: 'േ' }], ['ai', { v: 'ഐ', s: 'ൈ' }],
      ['o', { v: 'ഒ', s: 'ൊ' }], ['O', { v: 'ഓ', s: 'ോ' }], ['au ou', { v: 'ഔ', s: 'ൗ' }],
    ]],
    ['Consonants', [
      ['k c', 'ക'], ['kh', 'ഖ'], ['g', 'ഗ'], ['gh', 'ഘ'], ['ng', 'ങ'],
      ['ch', 'ച'], ['chh Ch', 'ഛ'], ['j', 'ജ'], ['jh', 'ഝ'], ['nj', 'ഞ'],
      ['T t', 'ട'], ['Th', 'ഠ'], ['D', 'ഡ'], ['Dh', 'ഢ'], ['N', 'ണ'],
      ['th', 'ത'], ['thh', 'ഥ'], ['d', 'ദ'], ['dh', 'ധ'], ['n', 'ന'],
      ['p', 'പ'], ['ph f', 'ഫ'], ['b', 'ബ'], ['bh', 'ഭ'], ['m', 'മ'],
      ['y', 'യ'], ['r', 'ര'], ['l', 'ല'], ['v w', 'വ'],
      ['S z', 'ശ'], ['sh', 'ഷ'], ['s', 'സ'], ['h', 'ഹ'],
      ['L', 'ള'], ['zh', 'ഴ'], ['R', 'റ'],
    ]],
    ['Special pairs', [
      ['nt', ['ന', 'റ']], ['tt', ['റ', 'റ']], ['TT', ['ട', 'ട']], ['tth', ['ത', 'ത']], ['cch', ['ച', 'ച']],
      ['nth', ['ന', 'ത']], ['ngng nng', ['ങ', 'ങ']], ['njnj nnj', ['ഞ', 'ഞ']], ['x', ['ക', 'സ']],
    ]],
    ['Signs', [['H', { m: 'ഃ' }]]],
  ];
  const LATIN = {};
  LATIN_GROUPS.forEach(([, rows]) => rows.forEach(([keys, val]) => {
    keys.split(' ').forEach((k) => { LATIN[k] = val; });
  }));
  // Capitals with no meaning of their own (e.g. at the start of a sentence) read as lowercase
  'BCFGJKMPVWY'.split('').forEach((c) => { if (!(c in LATIN)) LATIN[c] = LATIN[c.toLowerCase()]; });
  const LATIN_MAX = Math.max(...Object.keys(LATIN).map((k) => k.length));
  const CHILLU_OF = {};
  Object.entries(CHILLU_BASE).forEach(([ch, base]) => { if ('ണനരലള'.includes(base)) CHILLU_OF[base] = ch; });
  const LATIN_VOWEL_START = /^(a|i|u|e|o|A|I|U|E|O|R\^)/;

  function fromLatin(text) {
    let out = '';
    let pending = false; // last output is a consonant still waiting for its vowel
    const lastChar = () => Array.from(out).pop();
    const replaceLast = (c) => { out = Array.from(out).slice(0, -1).join('') + c; };
    // the pending consonant is alone (no cluster before it), so it may become a chillu or ം
    const standalone = () => { const a = Array.from(out); return a[a.length - 2] !== VIRAMA; };
    const endWord = () => {
      if (!pending) return;
      const c = lastChar();
      if (CHILLU_OF[c] && standalone()) replaceLast(CHILLU_OF[c]);
      else if (c === 'മ' && standalone()) replaceLast('ം');
      else out += VIRAMA;
      pending = false;
    };
    const consonant = (c) => {
      if (pending) {
        // r before another consonant is written as the chillu ർ (കർമ്മം, എല്ലാർക്കും)
        if (lastChar() === 'ര' && !'യവര'.includes(c) && standalone()) replaceLast('ർ');
        else out += VIRAMA;
      }
      out += c;
      pending = true;
    };

    let i = 0;
    while (i < text.length) {
      let key = null;
      for (let len = Math.min(LATIN_MAX, text.length - i); len > 0; len--) {
        if (text.substr(i, len) in LATIN) { key = text.substr(i, len); break; }
      }
      const ch = text[i];
      if (!key) {
        if (ch === '~' && pending) { // force a chillu (or ം after m)
          const c = lastChar();
          const forced = CHILLU_OF[c] || (c === 'മ' ? 'ം' : null);
          if (forced) { replaceLast(forced); pending = false; } else endWord();
        } else if (ch === '_' && pending) { // force a virama: പേര് = pEr_
          out += VIRAMA; pending = false;
        } else {
          endWord();
          out += ch;
        }
        i++;
        continue;
      }
      let val = LATIN[key];
      i += key.length;
      // "ng"/"nj" between vowels is almost always doubled: ഞങ്ങൾ (njangaL), മഞ്ഞ (manja)
      if ((key === 'ng' || key === 'nj') && out && !/\s$/.test(out) && LATIN_VOWEL_START.test(text.slice(i))) {
        val = [val, val];
      }
      if (typeof val === 'string') consonant(val);
      else if (Array.isArray(val)) val.forEach(consonant);
      else if (val.m) { if (pending) pending = false; out += val.m; }
      else if (pending) { out += val.s; pending = false; }
      else out += val.v;
    }
    endWord();
    return out;
  }

  const api = {
    analyze, tokenize, fromLatin, LATIN_GROUPS,
    CONSONANT_ROWS, VOWEL_ROWS, CONSONANTS, VOWELS, VOWEL_SIGNS, CHILLUS, MODIFIERS,
    DOTTED, VIRAMA,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Malayalam = api;
})(typeof window !== 'undefined' ? window : globalThis);
