# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static, dependency-free web page for learning Malayalam: paste text (or type it in Manglish) and it shows how each written syllable (akshara) is composed from Unicode code points, plus ISO 15919 transliteration, a casual "Manglish" romanization, approximate IPA, and learner notes. It also has a clickable alphabet reference with consonant + vowel combinations, and works offline as an installable PWA.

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
- **Offline:** `sw.js` is network-first with a cache fallback. Bump `CACHE` and its `FILES` list when site files change. `manifest.webmanifest` uses `icon-192.png` / `icon-512.png`, rendered from `favicon.svg`.
- **Font:** `fonts/` holds Noto Sans Malayalam (OFL, `fonts/OFL.txt`) Regular and Bold, subset to the Malayalam block as woff2 with `pyftsubset` (fonttools + brotli) from the app's `@expo-google-fonts/noto-sans-malayalam` TTFs. It is self-hosted, not loaded from Google Fonts, so the PWA works offline. `@font-face` uses `unicode-range`, so Latin text keeps the system font.
- **Speech:** uses `speechSynthesis` with an installed `ml-*` voice if there is one, otherwise links out to Google Translate.

## Dictionary

English → Malayalam, from the E.K. Kurup corpus (Olam, CC BY-SA 4.0: keep the credit visible wherever it is shown, and see `dictionary/README.md`).

- **`dictionary/build.js`** turns the source `ekkurup.yml` into the committed `dictionary/ekkurup.json` (about 10 MB). It uses a small hand-written parser, checked against js-yaml. It trims Malayalam synonym groups to 5 words and English ones to 8, replaces the colon-for-visarga (`:` → `ഃ`), and drops homograph numbers (`bank-1`).
- **`dictionary.js`** is pure search, packaged like `malayalam.js` (`window.MalayalamDictionary` / `module.exports`). `createDictionary(data).search(q)` ranks matches in this order: exact headword, the first 5 prefix matches, English synonyms (ranked by how early the word appears in an entry's synonym list), remaining prefix matches, then phrases containing the word. `test.js` covers it.
- **In the app**, the data loads lazily through `app/src/lib/dictionary-data.ts`. Metro's dev server can't lazy-load a file outside the project root directly, so keep that indirection. The Dictionary tab is the app's default route (`(tabs)/index.tsx`, `?q=` pre-fills the search; Explain is at `/explain`) and links each Malayalam word to `word/[text]`, which reuses the explorer's `WordCard`. The website doesn't use the dictionary yet.

## Expo app (`app/`)

A React Native + Expo Router app for iOS, Android and web, in progress (Dictionary, Explain and Alphabet; the website's writing pad is not ported yet). It imports the root `malayalam.js` unchanged through `app/src/lib/malayalam.ts`, which adds TypeScript types, so the engine stays the single source of truth. `app/metro.config.js` adds the repo root to `watchFolders` so Metro can reach that file. Routes are in `app/src/app/`, shared UI in `app/src/components/`, and theme, settings (AsyncStorage, same `ml-*` keys), and speech (`expo-speech`) in `app/src/lib/`. From `app/`, run `npm start`, `npm run web`, `npm run typecheck`, and `npm run build:web` (output goes to `dist/`, a single-page app). Follow `app/AGENTS.md`: install packages with `npx @expo/agent-cli install`, and never hand-edit `ios/` or `android/`. The app is not deployed yet.

Tab bar icons are SVG files in `app/assets/tab-icons/` (`<tab>.svg` outline, `<tab>-filled.svg` when selected), imported as components through `react-native-svg-transformer` (set up in `app/metro.config.js`, typed in `app/src/svg.d.ts`). They draw in `currentColor`, so the tab bar's tint colours them. The Alphabet ones (ക, Regular, and ExtraBold when selected) come from the Noto Sans Malayalam outline via `python3 app/scripts/make-alphabet-icon.py` (fonttools).

App icons and the splash image are rendered from the root `favicon.svg` by `node app/scripts/make-icons.js`, which needs `rsvg-convert` and ImageMagick. Rerun it after changing the artwork. `app/plugins/with-worklets-adapter-fix.js` works around an Expo SDK 58 bug that breaks native iOS builds (`WORKLETS_STABLE_API_TARGET` is missing for `ExpoModulesWorkletsAdapter`). Remove it once expo-modules-core sets that flag itself. Native iOS build: `cd app && LANG=en_US.UTF-8 npx expo run:ios --device --configuration Release`. The iOS bundle ID is `feregrino.no.malayalam` (it matches the App Store Connect record); Android's package is `no.feregri.malayalam`.

App Store material is in `app/store/`: `app-store.md` holds the listing text (`node app/store/check.js` checks it against Apple's length limits, and `asc.js` sends it and the screenshots through the App Store Connect API; see its header for the key setup), and `screenshots.sh` builds for a 6.9" simulator and saves screenshots to `app/store/screenshots/ios/`. It opens each screen with the `-route` launch argument, which `useLaunchRoute` in `(tabs)/_layout.tsx` reads, because iOS asks "Open in…?" before following a deep link.

Prefer offline, account-free tooling. The npm scripts start Expo with `--offline`, so the CLI never asks for an Expo login. The phone must be on the same Wi-Fi, and Expo Go is used without signing in. Avoid `--tunnel`, EAS and other Expo-account services unless the user asks for them. For standalone builds, default to local ones: `npx expo run:ios --device` (Xcode, free Apple ID) or `npx expo run:android --device` (Android Studio).

## Deploying

Every push to `main` runs `.github/workflows/deploy.yml`: it runs `node test.js`, publishes `index.html`, `privacy.html` (the app's privacy policy, linked from the App Store listing), `malayalam.js`, `sw.js`, `manifest.webmanifest`, the `fonts/` folder and the icons (`favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) to GitHub Pages (https://malayalam.feregri.no, custom domain set in the repo Pages settings), and creates a GitHub release tagged `v<run number>` with the site zipped as an asset. Only those files are deployed, so add any new site file to the "Assemble site" step (and to `FILES` in `sw.js`).
