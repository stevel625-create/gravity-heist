// Assembles www/, the copy of the game that ships inside the Android and iOS apps.
//   node tools/build-web.mjs             test build
//   node tools/build-web.mjs --release   store build: no shop, ads or "open all levels" button
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
process.chdir(new URL('..', import.meta.url).pathname);
rmSync('www', { recursive: true, force: true }); mkdirSync('www/fonts', { recursive: true });
for (const f of ['engine.js', 'levels.js', 'art.js', 'commerce.js', 'game.js']) cpSync(f, 'www/' + f);

// Fonts ship with the app so it looks right offline.
const FONTS = [['Barlow', 'barlow', 500], ['Barlow', 'barlow', 600], ['Barlow', 'barlow', 700], ['Londrina Solid', 'londrina-solid', 900]];
const faces = FONTS.map(([name, id, w]) => {
  const f = `${id}-latin-${w}-normal.woff2`; cpSync(`node_modules/@fontsource/${id}/files/${f}`, 'www/fonts/' + f);
  return `@font-face{font-family:"${name}";font-weight:${w};src:url(fonts/${f}) format("woff2")}`;
}).join('\n');
writeFileSync('www/native.css', faces + '\n' + readFileSync('native/native.css', 'utf8'));
await build({ entryPoints: ['native/native.js'], bundle: true, format: 'iife', target: 'es2020', outfile: 'www/native.js' });

let html = readFileSync('index.html', 'utf8');
const swap = (a, b) => { if (html.split(a).length !== 2) throw Error('index.html changed, expected once: ' + a); html = html.replace(a, () => b); };
swap(html.match(/<link href="https:\/\/fonts[^>]*>/)[0], '');
swap('initial-scale=1"', 'initial-scale=1,viewport-fit=cover"');
swap('</head>', '<link rel="stylesheet" href="native.css">\n</head>');
swap('<script src="engine.js">', `<script>globalThis.RELEASE=${process.argv.includes('--release')}</script>\n<script src="native.js"></script>\n<script src="engine.js">`);
writeFileSync('www/index.html', html);
