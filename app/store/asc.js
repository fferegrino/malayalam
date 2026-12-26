// App Store Connect API client with no dependencies. Fills the listing from app-store.md
// and uploads the screenshots in screenshots/ios/.
//
//   ASC_KEY_ID=… ASC_ISSUER_ID=… node app/store/asc.js <command>
//
// The key is read from ~/.appstoreconnect/private_keys/AuthKey_<ASC_KEY_ID>.p8, where
// Apple's own tools (altool, xcodebuild) also look for it.
//
// Commands:
//   status        show the app, its versions and builds
//   metadata      text, URLs, categories, age rating, review notes, copyright (en-GB + es-MX)
//   screenshots   replace the 6.9" iPhone screenshots for each locale
//   price-free    make the app free in every territory
//   availability  sell in every territory, and in new ones as Apple adds them
//   get <path>    print any GET response, e.g. get /v1/apps
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const BUNDLE_ID = 'feregrino.no.malayalam';
// The record's primary language is English (UK).
const LOCALES = { en: 'en-GB', es: 'es-MX' };
const SHOTS = path.join(__dirname, 'screenshots/ios');

const { ASC_KEY_ID: KEY_ID, ASC_ISSUER_ID: ISSUER } = process.env;
if (!KEY_ID || !ISSUER) { console.error('Set ASC_KEY_ID and ASC_ISSUER_ID'); process.exit(1); }
const KEY = fs.readFileSync(path.join(os.homedir(), '.appstoreconnect/private_keys', `AuthKey_${KEY_ID}.p8`));

function token() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const data = `${b64({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' })}.${b64({ iss: ISSUER, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' })}`;
  const sig = crypto.sign('sha256', Buffer.from(data), { key: KEY, dsaEncoding: 'ieee-p1363' });
  return `${data}.${sig.toString('base64url')}`;
}

async function api(method, url, body) {
  const res = await fetch(url.startsWith('http') ? url : `https://api.appstoreconnect.apple.com${url}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const errs = (json.errors || []).map((e) => `${e.title}: ${e.detail}`).join('\n  ');
    throw new Error(`${method} ${url} → ${res.status}\n  ${errs || text}`);
  }
  return json;
}
const get = (u) => api('GET', u);
const post = (type, attributes, relationships) => api('POST', `/v1/${type}`, { data: { type, attributes, relationships } });
const patch = (type, id, attributes, relationships) => api('PATCH', `/v1/${type}/${id}`, { data: { type, id, attributes, relationships } });
const rel = (type, id) => ({ data: { type, id } });

// Fields from app-store.md: <!-- field:<name>:<lang> --> … <!-- /field -->, plus the App information table.
const md = fs.readFileSync(path.join(__dirname, 'app-store.md'), 'utf8');
const field = (name, lang) => md.match(new RegExp(`<!-- field:${name}:${lang} -->\\n([\\s\\S]*?)\\n<!-- /field -->`))?.[1];
const info = (label) => md.match(new RegExp(`^\\| ${label} \\| (.*?) \\|$`, 'm'))?.[1];

async function findApp() {
  const { data } = await get(`/v1/apps?filter[bundleId]=${BUNDLE_ID}`);
  if (!data.length) throw new Error(`No App Store Connect record for ${BUNDLE_ID} yet. Create it under My Apps → New App.`);
  return data[0];
}
// The version being prepared (not yet live), and the app info that goes with it.
async function editable(app) {
  const versions = (await get(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS`)).data;
  const version = versions.find((v) => !['READY_FOR_SALE', 'REPLACED_WITH_NEW_VERSION', 'REMOVED_FROM_SALE'].includes(v.attributes.appStoreState));
  const infos = (await get(`/v1/apps/${app.id}/appInfos`)).data;
  const appInfo = infos.find((i) => i.attributes.appStoreState !== 'READY_FOR_SALE') || infos[0];
  if (!version) throw new Error('No editable App Store version.');
  return { version, appInfo };
}

async function status() {
  const app = await findApp();
  console.log(`${app.attributes.name} (${app.id}), primary locale ${app.attributes.primaryLocale}`);
  for (const v of (await get(`/v1/apps/${app.id}/appStoreVersions`)).data) console.log(`  version ${v.attributes.versionString}: ${v.attributes.appStoreState}`);
  for (const b of (await get(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5`)).data) console.log(`  build ${b.attributes.version}: ${b.attributes.processingState}`);
}

// Create or update the localization for a locale in a to-many relationship.
async function upsertLocalization(listUrl, type, parentRel, locale, attributes) {
  const existing = (await get(listUrl)).data.find((l) => l.attributes.locale === locale);
  if (existing) return patch(type, existing.id, attributes);
  return post(type, { locale, ...attributes }, parentRel);
}

async function metadata() {
  const app = await findApp();
  const { version, appInfo } = await editable(app);
  const first = version.attributes.versionString === '1.0.0' || version.attributes.versionString === '1.0';

  // Content rights (third-party content: yes) can't be set through the API; it's under App Information.
  await patch('appInfos', appInfo.id, undefined, {
    primaryCategory: rel('appCategories', 'EDUCATION'),
    secondaryCategory: rel('appCategories', 'REFERENCE'),
  });
  console.log('categories: ok');

  for (const [lang, locale] of Object.entries(LOCALES)) {
    await upsertLocalization(`/v1/appInfos/${appInfo.id}/appInfoLocalizations`, 'appInfoLocalizations',
      { appInfo: rel('appInfos', appInfo.id) }, locale, {
        name: field('name', lang) || info('Name'),
        subtitle: field('subtitle', lang),
        privacyPolicyUrl: info('Privacy policy URL'),
      });
    await upsertLocalization(`/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations`, 'appStoreVersionLocalizations',
      { appStoreVersion: rel('appStoreVersions', version.id) }, locale, {
        description: field('description', lang),
        keywords: field('keywords', lang),
        promotionalText: field('promo', lang),
        supportUrl: info('Support URL'),
        marketingUrl: info('Marketing URL'),
        // Apple refuses "What's New" on an app's first version.
        ...(first ? {} : { whatsNew: field('whatsnew', lang) }),
      });
    console.log(`${locale} text: ok`);
  }

  await patch('appStoreVersions', version.id, { copyright: info('Copyright') });

  // Age rating: none of anything, except mild profanity (the dictionary has some), as in app-store.md.
  const decl = (await get(`/v1/appInfos/${appInfo.id}/ageRatingDeclaration`)).data;
  const attrs = {};
  for (const k of ['alcoholTobaccoOrDrugUseOrReferences', 'contests', 'gamblingSimulated', 'gunsOrOtherWeapons',
    'horrorOrFearThemes', 'matureOrSuggestiveThemes', 'medicalOrTreatmentInformation', 'profanityOrCrudeHumor',
    'sexualContentGraphicAndNudity', 'sexualContentOrNudity', 'violenceCartoonOrFantasy', 'violenceRealistic',
    'violenceRealisticProlongedGraphicOrSadistic']) attrs[k] = 'NONE';
  for (const k of ['advertising', 'ageAssurance', 'datingAndRelationships', 'gambling', 'healthOrWellnessTopics',
    'lootBox', 'messagingAndChat', 'parentalControls', 'sharedLocation', 'socialMedia', 'socialMediaAgeRestricted',
    'unrestrictedWebAccess', 'userGeneratedContent']) attrs[k] = false;
  for (const k of Object.keys(attrs)) if (!(k in decl.attributes)) delete attrs[k];
  attrs.profanityOrCrudeHumor = 'INFREQUENT_OR_MILD';
  await patch('ageRatingDeclarations', decl.id, attrs);
  console.log('age rating: ok');

  const review = { notes: field('reviewnotes', 'en'), demoAccountRequired: false };
  try {
    const existing = (await get(`/v1/appStoreVersions/${version.id}/appStoreReviewDetail`)).data;
    if (existing) await patch('appStoreReviewDetails', existing.id, review);
    else throw new Error('none');
  } catch {
    await post('appStoreReviewDetails', review, { appStoreVersion: rel('appStoreVersions', version.id) });
  }
  console.log('review notes, copyright: ok');
}

async function screenshots() {
  const app = await findApp();
  const { version } = await editable(app);
  const files = fs.readdirSync(SHOTS).filter((f) => f.endsWith('.png')).sort();
  const locs = (await get(`/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations`)).data;
  for (const loc of locs) {
    const sets = (await get(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`)).data;
    let set = sets.find((s) => s.attributes.screenshotDisplayType === 'APP_IPHONE_67');
    if (set) {
      for (const s of (await get(`/v1/appScreenshotSets/${set.id}/appScreenshots`)).data) await api('DELETE', `/v1/appScreenshots/${s.id}`);
    } else {
      set = (await post('appScreenshotSets', { screenshotDisplayType: 'APP_IPHONE_67' },
        { appStoreVersionLocalization: rel('appStoreVersionLocalizations', loc.id) })).data;
    }
    for (const f of files) {
      const buf = fs.readFileSync(path.join(SHOTS, f));
      const shot = (await post('appScreenshots', { fileName: f, fileSize: buf.length },
        { appScreenshotSet: rel('appScreenshotSets', set.id) })).data;
      for (const op of shot.attributes.uploadOperations) {
        const headers = Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value]));
        const res = await fetch(op.url, { method: op.method, headers, body: buf.subarray(op.offset, op.offset + op.length) });
        if (!res.ok) throw new Error(`upload ${f} → ${res.status}`);
      }
      await patch('appScreenshots', shot.id, { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') });
    }
    console.log(`${loc.attributes.locale}: ${files.length} screenshots uploaded`);
  }
}

async function priceFree() {
  const app = await findApp();
  const points = (await get(`/v1/apps/${app.id}/appPricePoints?filter[territory]=USA&limit=200`)).data;
  const free = points.find((p) => Number(p.attributes.customerPrice) === 0);
  await api('POST', '/v1/appPriceSchedules', {
    data: {
      type: 'appPriceSchedules',
      relationships: {
        app: rel('apps', app.id),
        baseTerritory: rel('territories', 'USA'),
        manualPrices: { data: [{ type: 'appPrices', id: '${price}' }] },
      },
    },
    included: [{ type: 'appPrices', id: '${price}', attributes: { startDate: null }, relationships: { appPricePoint: rel('appPricePoints', free.id) } }],
  });
  console.log('price: free');
}

async function availability() {
  const app = await findApp();
  const territories = (await get('/v1/territories?limit=200')).data.map((t) => t.id);
  await api('POST', '/v2/appAvailabilities', {
    data: {
      type: 'appAvailabilities',
      attributes: { availableInNewTerritories: true },
      relationships: {
        app: rel('apps', app.id),
        territoryAvailabilities: { data: territories.map((t) => ({ type: 'territoryAvailabilities', id: `\${${t}}` })) },
      },
    },
    included: territories.map((t) => ({
      type: 'territoryAvailabilities', id: `\${${t}}`, attributes: { available: true },
      relationships: { territory: rel('territories', t) },
    })),
  });
  console.log(`available in ${territories.length} territories`);
}

const [cmd, arg] = process.argv.slice(2);
const commands = { status, metadata, screenshots, 'price-free': priceFree, availability, get: async () => console.log(JSON.stringify(await get(arg), null, 2)) };
(commands[cmd] || (() => { console.error(`Commands: ${Object.keys(commands).join(', ')}`); process.exit(1); }))()
  .catch((e) => { console.error(e.message); process.exit(1); });
