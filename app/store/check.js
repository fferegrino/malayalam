// Checks the App Store fields in app-store.md against App Store Connect's limits.
const fs = require('fs');
const md = fs.readFileSync(__dirname + '/app-store.md', 'utf8');
const LIMITS = { name: 30, subtitle: 30, promo: 170, keywords: 100, description: 4000, whatsnew: 4000, reviewnotes: 4000 };
let ok = true;
for (const [, field, lang, body] of md.matchAll(/<!-- field:(\w+):(\w+) -->\n([\s\S]*?)\n<!-- \/field -->/g)) {
  const n = [...body].length, max = LIMITS[field];
  const bad = n > max || (field === 'keywords' && /, /.test(body));
  if (bad) ok = false;
  console.log(`${bad ? 'FAIL' : 'ok  '} ${field}:${lang} ${n}/${max}`);
}
process.exit(ok ? 0 : 1);
