// Run from the project root:  node disable-ads.cjs
// Removes the native ads package + plugin and makes the ads code a no-op. Safe to run twice.
const fs = require('fs');
const PKG = 'react-native-google-mobile-ads';
const read = (f) => fs.readFileSync(f, 'utf8');
const write = (f, s) => fs.writeFileSync(f, s);

for (const f of ['app.json', 'package.json', 'src/ads/index.ts']) {
  if (!fs.existsSync(f)) { console.error(`ERROR: ${f} not found. Run this from the folder that contains app.json.`); process.exit(1); }
}

// 1) app.json: drop the AdMob plugin entry
const app = JSON.parse(read('app.json'));
const plugins = app.expo && app.expo.plugins;
if (Array.isArray(plugins)) {
  const before = plugins.length;
  app.expo.plugins = plugins.filter((p) => (Array.isArray(p) ? p[0] : p) !== PKG);
  console.log(`app.json: removed ${before - app.expo.plugins.length} plugin entry`);
}
write('app.json', JSON.stringify(app, null, 2) + '\n');

// 2) package.json: drop the dependency
const pkg = JSON.parse(read('package.json'));
let removed = false;
for (const k of ['dependencies', 'devDependencies']) {
  if (pkg[k] && pkg[k][PKG]) { delete pkg[k][PKG]; removed = true; }
}
write('package.json', JSON.stringify(pkg, null, 2) + '\n');
console.log(`package.json: ${removed ? 'removed' : 'no'} dependency`);

// 3) src/ads/index.ts: getAdsModule() returns null
let ts = read('src/ads/index.ts');
const re = /export function getAdsModule\(\)[\s\S]*?\n\}\n/;
if (re.test(ts)) {
  ts = ts.replace(re,
    "// TEMPORARILY DISABLED: the native ads package is removed from this build.\n" +
    "export function getAdsModule(): any | null {\n  return null;\n}\n");
  ts = ts.replace(/^import Constants from 'expo-constants';\r?\n/m, '').replace(/^import \{ Platform \} from 'react-native';\r?\n/m, '');
  write('src/ads/index.ts', ts);
  console.log('src/ads/index.ts: ads disabled');
} else {
  console.log('src/ads/index.ts: already disabled');
}
console.log('\nDone. Now run: npm install');
