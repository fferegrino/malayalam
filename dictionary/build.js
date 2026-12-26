#!/usr/bin/env node
// Builds dictionary/ekkurup.json from the E.K. Kurup corpus (olam.in, CC BY-SA 4.0).
//
//   curl -LO https://olam.in/files/ekkurup.tar.gz && tar xzf ekkurup.tar.gz
//   node dictionary/build.js ekkurup.yml
//
// The source is YAML, but in a fixed shape, so a small parser keeps the repo
// dependency-free:
//
//   - head: water
//     senses:
//       - pos: noun
//         en: [[H2O, Adam's ale], [sea, ocean, lake, river]]
//         ml: [[ജലം, വെള്ളം, ...], [...]]
//
// Output: { source, licence, url, entries: [[head, [[pos, en, ml], ...]], ...] }
// where en and ml are lists of synonym groups (synsets), most common first.
// Each Malayalam group keeps only its first ML_MAX words: they are listed
// roughly by how common they are, and the tail is mostly rare Sanskrit forms.
'use strict';
const fs = require('fs');
const path = require('path');

const ML_MAX = 5;
const EN_MAX = 8;

// Parse a YAML flow sequence of sequences: [[a, 'b, c', "d"], [e]]
function parseFlow(s) {
  let i = 0;
  const fail = (msg) => { throw new Error(`${msg} at ${i} in: ${s.slice(0, 120)}`); };
  const ws = () => { while (s[i] === ' ') i++; };
  function scalar() {
    ws();
    if (s[i] === "'") {
      let out = '';
      i++;
      for (;;) {
        if (i >= s.length) fail('unterminated single quote');
        if (s[i] === "'") {
          if (s[i + 1] === "'") { out += "'"; i += 2; continue; }
          i++;
          return out;
        }
        out += s[i++];
      }
    }
    if (s[i] === '"') {
      let out = '';
      i++;
      for (;;) {
        if (i >= s.length) fail('unterminated double quote');
        if (s[i] === '\\') { out += JSON.parse(`"${s[i]}${s[i + 1]}"`); i += 2; continue; }
        if (s[i] === '"') { i++; return out; }
        out += s[i++];
      }
    }
    const start = i;
    while (i < s.length && !(s[i] === ',' && s[i + 1] === ' ') && s[i] !== ']') i++;
    return s.slice(start, i).trim();
  }
  function seq(item) {
    ws();
    if (s[i] !== '[') fail('expected [');
    i++;
    const out = [];
    ws();
    if (s[i] === ']') { i++; return out; }
    for (;;) {
      out.push(item());
      ws();
      if (s[i] === ',') { i++; continue; }
      if (s[i] === ']') { i++; return out; }
      fail('expected , or ]');
    }
  }
  const v = seq(() => seq(scalar));
  ws();
  if (i !== s.length) fail('trailing text');
  return v;
}

function unquote(s) {
  s = s.trim();
  if (s.startsWith('"')) return JSON.parse(s);
  if (s.startsWith("'")) return s.slice(1, -1).replace(/''/g, "'");
  return s;
}

// The corpus writes the visarga ഃ as an ASCII colon (ദു:ഖം); fix it so the
// analysis engine reads those words correctly.
const fixMl = (w) => w.normalize('NFC').replace(/([ഀ-ൿ]):/g, '$1ഃ').trim();

function parse(text) {
  const entries = [];
  let entry = null, sense = null;
  text.split('\n').forEach((line, n) => {
    let m;
    if (!line.trim()) return;
    if ((m = line.match(/^- head: (.*)$/))) {
      entry = [unquote(m[1]), []];
      entries.push(entry);
    } else if (line === '  senses:') {
      // nothing to do
    } else if ((m = line.match(/^ {4}- pos: (.*)$/))) {
      sense = [unquote(m[1]), [], []];
      entry[1].push(sense);
    } else if ((m = line.match(/^ {6}(en|ml): (.*)$/))) {
      sense[m[1] === 'en' ? 1 : 2] = parseFlow(m[2]);
    } else {
      throw new Error(`line ${n + 1}: unexpected ${JSON.stringify(line.slice(0, 80))}`);
    }
  });
  return entries;
}

function build(entries) {
  const out = [];
  for (const [head, senses] of entries) {
    const kept = [];
    for (const [pos, en, ml] of senses) {
      const mlGroups = ml
        .map((g) => [...new Set(g.map(fixMl).filter(Boolean))].slice(0, ML_MAX))
        .filter((g) => g.length);
      if (!mlGroups.length) continue;
      const enGroups = en.map((g) => g.filter(Boolean).slice(0, EN_MAX)).filter((g) => g.length);
      kept.push([pos, enGroups, mlGroups]);
    }
    // Homographs are numbered (bank-1, bank-2); the search lists both under "bank".
    if (kept.length) out.push([head.replace(/-\d+$/, ''), kept]);
  }
  return out;
}

if (require.main === module) {
  const src = process.argv[2];
  if (!src) { console.error('usage: node dictionary/build.js path/to/ekkurup.yml'); process.exit(1); }
  const entries = build(parse(fs.readFileSync(src, 'utf8')));
  const data = {
    source: 'E.K. Kurup corpus',
    licence: 'CC BY-SA 4.0',
    url: 'https://olam.in/p/open/ekkurup',
    entries,
  };
  const dest = path.join(__dirname, 'ekkurup.json');
  fs.writeFileSync(dest, JSON.stringify(data));
  console.log(`${entries.length} entries → ${path.relative(process.cwd(), dest)} (${(fs.statSync(dest).size / 1e6).toFixed(1)} MB)`);
}

module.exports = { parse, parseFlow, build };
