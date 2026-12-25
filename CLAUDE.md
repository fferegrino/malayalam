# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static, dependency-free web page for learning Malayalam: paste text (or type it in Manglish) and it shows how each written syllable (akshara) is composed from Unicode code points, plus ISO 15919 transliteration, a casual "Manglish" romanization, approximate IPA, and learner notes. It also has a clickable alphabet reference with consonant + vowel combinations, a reading quiz, and works offline as an installable PWA.

## Running and testing

There is no build, package manager or linter. Open `index.html` directly in a browser (`open index.html`); it works from `file://` (the service worker only registers over http(s)). Engine tests: `node test.js` (plain `assert`, also run in CI).

The engine is plain JS that also exports via `module.exports`, so check transliteration from Node:

```sh
node -e 'const M=require("./malayalam.js"); const r=M.analyze("ക്ലിന്റ്"); console.log(r.iso, r.casual, r.ipa)'
# → klinṟŭ klint(u) klintɨ
```

Headless Chrome screenshots are a quick way to verify layout:
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --window-size=1200,1800 --screenshot=out.png "file://$PWD/index.html#<url-encoded text>"` (the URL hash pre-fills the input).

## Architecture

Two files, loaded via a classic `<script>` tag (no modules, so `file://` works):

- **`malayalam.js`** — pure analysis engine, exposed as `window.Malayalam` / `module.exports`. No DOM access.
  - Data tables at the top (`CONSONANT_ROWS`, `VOWEL_ROWS`, `CHILLU_BASE`, `MODIFIERS`) are the single source of truth for each letter's ISO, IPA, casual spelling, pronunciation hint, and (for vowel signs) visual position (`left`/`right`/`below`/`split`). The UI's alphabet chart is generated from these same tables.
  - Pipeline: `tokenize` (NFC-normalizes, then `parseAkshara` greedily consumes `[dot reph] C (് C)* [vowel signs] [modifiers]`, independent vowels, chillus, old-style chillus `C + ് + ZWJ`, and visible viramas `് + ZWNJ`) → `analyze` groups aksharas into words and, per akshara, attaches `iso/casual/ipa` (`romanizeAkshara`), learner `notes` (`explain`), cumulative `steps` (ക → ക് → ക്ല → ക്ലി) and `described` parts for display.
  - Romanization is context-sensitive via `ctx = {wordInitial, wordFinal}`: a word-final virama becomes the samvruthokaram (`ŭ` / casual `(u)` / IPA `ɨ`), and word-initial ന is dental in IPA. Special consonant pairs (ന്റ → nt, റ്റ → tt, ക്ഷ, ങ്ങ, ഞ്ഞ, geminates) are handled in `SPECIAL_PAIRS` / `romanizeConsonants`, and their explanations in `conjunctNote`. Keep those two in sync when adding special cases.
  - Every romanization has four outputs (`iso`, `casual`, `ipa`, `es`), all accumulated together via `KEYS`/`add`. `es` is a respelling for Spanish speakers. It comes from the `ES` table, which also holds Spanish hints (`hintEs`), and it applies Spanish spelling rules such as gue/gui. `soundTips` adds per-language tips for tricky cases. When adding a letter or special pair, fill in all four outputs and the Spanish hint.
  - `fromLatin` is a Mozhi-style phonetic keyboard (Latin → Malayalam), driven by `LATIN_GROUPS` (also rendered as the UI's key chart). Consonants in a row join with a virama; at word end n/N/r/l/L become chillus, m becomes ം, others get ്; `_` forces a virama, `~` a chillu or ം. Add cases to `test.js` when changing it.
  - `DOTTED` is deliberately `''`: browsers draw their own dotted circle under a lone combining mark, and adding U+25CC doubles it.
- **`index.html`** — all CSS and UI code inline. `render()` calls `Malayalam.analyze` and builds the HTML from strings (always pass text through `esc` / `mlWrap`; `mlWrap` puts Malayalam runs in the Malayalam font stack). State is saved in `localStorage` (`ml-text`, and `ml-lang` for the English/Español pronunciation-guide toggle) and the URL hash. Changing the language re-renders both the analysis and the chart through `say()` / `hintOf()`. The alphabet chart's consonant cells use `data-select` (they open a combinations panel built from `COMBO_MARKS`), while every other cell uses `data-insert`. Consonant groups wrap side by side, so `placeCombos` measures `offsetTop` to put the panel after the last group on the selected group's visual row. It runs again on resize.
- **Manglish input:** the `#latin` field writes `fromLatin(...)` into the textarea. Editing the textarea (or clicking examples / chart cells) clears it, since there is no Malayalam → Latin back-conversion.
- **Reading quiz** (`#quiz-box`, `drawQuiz()`): levels `letters`, `signs`, `clusters`, `words` (`LEVELS`, `CLUSTERS`, `WORDS` with English/Spanish meanings) and modes choose/type. Distractors are picked by `similarity()`. Typed answers are checked by `accepts()`, which takes the casual, Spanish or ISO spelling without diacritics, or anything `fromLatin` turns into the same text. Missed items come back 3 questions later. Level and mode are saved in `localStorage` (`ml-quiz`).
- **Offline:** `sw.js` is network-first with a cache fallback. Bump `CACHE` and its `FILES` list when site files change. `manifest.webmanifest` uses `icon-192.png` / `icon-512.png`, rendered from `favicon.svg`.
- **Speech:** uses `speechSynthesis` with an installed `ml-*` voice if there is one, otherwise links out to Google Translate.

## Deploying

Every push to `main` runs `.github/workflows/deploy.yml`: it runs `node test.js`, publishes `index.html`, `malayalam.js`, `sw.js`, `manifest.webmanifest` and the icons (`favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) to GitHub Pages (https://malayalam.feregri.no, custom domain set in the repo Pages settings), and creates a GitHub release tagged `v<run number>` with the site zipped as an asset. Only those files are deployed, so add any new site file to the "Assemble site" step (and to `FILES` in `sw.js`).
