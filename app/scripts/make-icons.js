#!/usr/bin/env node
// Renders the app icons and splash image from the website's favicon.svg (the
// white മ on teal), so the app and the site share one piece of artwork.
//
//   node scripts/make-icons.js     (needs rsvg-convert and ImageMagick: brew install librsvg imagemagick)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const favicon = fs.readFileSync(path.join(root, '..', 'favicon.svg'), 'utf8');
const glyph = favicon.match(/<path[^>]*\/>/)[0].replace(/ fill="[^"]*"/, ''); // the മ outline, in a 64×64 box
const TEAL = '#0f7b6c';
const TEAL_LIGHT = '#4fc1ae'; // the site's dark-mode accent

// A 64×64 SVG: optional background, the glyph scaled about the centre.
function svg({ bg, rounded, color, scale }) {
  const rect = bg ? `<rect width="64" height="64"${rounded ? ' rx="14"' : ''} fill="${bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${rect}` +
    `<g fill="${color}" transform="translate(32 32) scale(${scale}) translate(-32 -32)">${glyph}</g></svg>`;
}

const outputs = {
  // iOS masks the corners itself and rejects transparency in the main icon.
  'icon.png': [1024, svg({ bg: TEAL, color: '#fff', scale: 0.9 })],
  // iOS 18+ dark and tinted home-screen variants: the system draws the background.
  'ios-dark.png': [1024, svg({ color: TEAL_LIGHT, scale: 0.9 })],
  'ios-tinted.png': [1024, svg({ color: '#fff', scale: 0.9 })],
  // Android adaptive icon: the launcher crops to a shape, so keep the glyph in the safe zone.
  'android-icon-foreground.png': [512, svg({ color: '#fff', scale: 0.72 })],
  'android-icon-background.png': [512, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${TEAL}"/></svg>`],
  'android-icon-monochrome.png': [432, svg({ color: '#fff', scale: 0.72 })],
  // Splash: the rounded tile, as on the website, over the page background.
  'splash-icon.png': [1024, svg({ bg: TEAL, rounded: true, color: '#fff', scale: 1 })],
  'favicon.png': [48, favicon],
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'));
for (const [name, [size, content]] of Object.entries(outputs)) {
  const src = path.join(tmp, name + '.svg');
  fs.writeFileSync(src, content);
  const dest = path.join(root, 'assets', name);
  execFileSync('rsvg-convert', ['-w', String(size), '-h', String(size), '-o', dest, src]);
  // The App Store rejects an app icon with an alpha channel, even a fully opaque one.
  if (name === 'icon.png') execFileSync('magick', [dest, '-alpha', 'off', dest]);
  console.log(`assets/${name} (${size}×${size})`);
}
fs.rmSync(tmp, { recursive: true });
