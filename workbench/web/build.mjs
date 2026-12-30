/** Bundle only browser entry points, with the same shell and FourJS CSS as the desktop app. */
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import { EDITOR_BASE_CSS } from '@danielsimonjr/fourjs-ui/editor';
import { toHTML } from '@danielsimonjr/mathts-workbook';
import entries from './entries.json' with { type: 'json' };
import { browserRuntimePlugin } from './engine-build.mjs';
import { browserFilesPlugin } from './files-build.mjs';

const web = dirname(fileURLToPath(import.meta.url));
const { values } = parseArgs({ options: { out: { type: 'string' } } });
const out = resolve(values.out ?? resolve(web, 'dist'));
const read = (file) => readFile(resolve(web, file), 'utf8');
const version = JSON.parse(await read('../package.json')).version;
const workbookVersion = JSON.parse(await read('../../workbook/package.json')).version;
const assets = new Map();
for (const file of ['mathts-as.wasm', 'wasm-manifest.json']) {
  assets.set(file, await readFile(resolve(web, '../../functions/dist/wasm', file)));
}
const hash = (bytes) => createHash('sha256').update(bytes);
const styleHash = hash(EDITOR_BASE_CSS).digest('base64');
const printCss = toHTML({ cells: [] }).match(/<style>([\s\S]*?)<\/style>/)?.[1];
if (!printCss) throw Error('Workbook stylesheet unavailable');
let html = (await read('../index.html'))
  .replace('FOURJS_STYLE_HASH', styleHash + "' 'sha256-" + hash(printCss).digest('base64'))
  .replace(
    "script-src 'self';",
    "script-src 'self'; worker-src 'self'; connect-src 'self'; manifest-src 'self'; frame-src 'self';"
  )
  .replace(
    'width=device-width,initial-scale=1',
    'width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content'
  )
  .replace(/    <link rel="stylesheet".*\n/g, '')
  .replace(
    '<script type="module" src="renderer.js"></script>',
    `<meta name="theme-color" content="#006b60" />
    <meta name="apple-mobile-web-app-title" content="MathTS" />
    <meta name="workbench-build" content="BUILD_ID" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="icon" href="./icon-192.png" />
    <link rel="apple-touch-icon" href="./icon-180.png" />
    <link rel="stylesheet" href="./app.css" />
    <script type="module" src="./app.js"></script>`
  )
  .replace(
    '<body>',
    '<body class="web"><noscript>MathTS Workbench requires JavaScript to edit and run workbooks on this device.</noscript>'
  );
if (!html.includes('BUILD_ID') || html.includes('renderer.js'))
  throw Error('Workbench shell changed. Check web entry points.');
const css = ['../workbench', '../library', '../navigator', '../notebook', 'phone'];
assets.set('app.css', (await Promise.all(css.map((file) => read(file + '.css')))).join('\n'));
for (const file of ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']) {
  assets.set(file, await readFile(resolve(web, file)));
}
for (const entry of entries.entryPoints) {
  const name = entry.slice(0, -4);
  const worker = name !== 'app';
  const result = await build({
    entryPoints: [resolve(web, entry)],
    bundle: true,
    platform: 'browser',
    target: ['es2022', 'safari16.4'],
    format: 'esm',
    minify: true,
    write: false,
    legalComments: 'inline',
    plugins: worker ? [browserRuntimePlugin(), browserFilesPlugin()] : [],
    define: {
      __PKG_VERSION__: JSON.stringify(workbookVersion),
      __WORKBENCH_VERSION__: JSON.stringify(version),
      __INSTALLERS_READY__: JSON.stringify(process.env.WORKBENCH_INSTALLERS === 'true'),
      ...(worker ? { Worker: 'undefined' } : {}),
    },
  });
  if (result.outputFiles.length !== 1) throw Error('Unexpected outputs for ' + name);
  assets.set(name + '.js', result.outputFiles[0].contents);
}
const service = await read('sw.js');
const digest = hash(html).update(service);
for (const [name, bytes] of assets) digest.update(name).update(bytes);
const id = digest.digest('hex').slice(0, 16);
html = html.replace('BUILD_ID', id);
assets.set('index.html', html);
const manifest = Object.fromEntries(
  Array.from(assets, ([file, bytes]) => [file, 'sha256-' + hash(bytes).digest('base64')])
);
assets.set('sw.js', service.replace('BUILD_ID', id).replace('ASSET_MAP', JSON.stringify(manifest)));
await mkdir(out, { recursive: true });
for (const [name, data] of assets) await writeFile(resolve(out, name), data);
console.log('MathTS Workbench ' + version + ' (' + id + ') built in ' + out);
