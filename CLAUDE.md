# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static, dependency-free web page for learning Malayalam: paste text and it shows how each written syllable (akshara) is composed from Unicode code points, plus ISO 15919 transliteration, a casual "Manglish" romanization, approximate IPA, and learner notes. It also has a clickable alphabet reference with consonant + vowel combinations.

## Running and testing

There is no build, package manager, linter or test suite. Open `index.html` directly in a browser (`open index.html`); it works from `file://`.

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
  - `DOTTED` is deliberately `''`: browsers draw their own dotted circle under a lone combining mark, and adding U+25CC doubles it.
- **`index.html`** — all CSS and UI code inline. `render()` calls `Malayalam.analyze` and builds the HTML from strings (always pass text through `esc` / `mlWrap`; `mlWrap` puts Malayalam runs in the Malayalam font stack). State is saved in `localStorage` (`ml-text`, and `ml-lang` for the English/Español pronunciation-guide toggle) and the URL hash. Changing the language re-renders both the analysis and the chart through `say()` / `hintOf()`. The alphabet chart's consonant cells use `data-select` (they open a combinations panel built from `COMBO_MARKS`), while every other cell uses `data-insert`. Consonant groups wrap side by side, so `placeCombos` measures `offsetTop` to put the panel after the last group on the selected group's visual row. It runs again on resize.
- **Speech:** uses `speechSynthesis` with an installed `ml-*` voice if there is one, otherwise links out to Google Translate.

## Deploying

Every push to `main` runs `.github/workflows/deploy.yml`: it smoke-tests the engine in Node, publishes `index.html`, `malayalam.js` and the favicons (`favicon.svg`, `apple-touch-icon.png`) to GitHub Pages (https://malayalam.feregri.no, custom domain set in the repo Pages settings), and creates a GitHub release tagged `v<run number>` with the site zipped as an asset. Only those files are deployed, so add any new site file to the "Assemble site" step.
