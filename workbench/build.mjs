import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = dirname(fileURLToPath(import.meta.url));
const outdir = resolve(root, 'dist');
const minify = process.argv.includes('--minify');

await mkdir(outdir, { recursive: true });
const tests = (await readdir(root))
  .filter((file) => file.endsWith('.test.mts'))
  .map((file) => resolve(root, file));

const node = {
  bundle: true,
  platform: 'node',
  packages: 'external',
  target: 'node22',
  sourcemap: true,
  minify,
};

await Promise.all([
  build({
    ...node,
    entryPoints: [resolve(root, 'index.mts')],
    outfile: resolve(outdir, 'index.js'),
    format: 'esm',
  }),
  build({
    ...node,
    entryPoints: [resolve(root, 'cli.mts')],
    outfile: resolve(outdir, 'cli.js'),
    format: 'esm',
    banner: { js: '#!/usr/bin/env node' },
  }),
  build({
    ...node,
    entryPoints: [
      resolve(root, 'main.mts'),
      resolve(root, 'worker.mts'),
      resolve(root, 'document-worker.mts'),
      resolve(root, 'preview-worker.mts'),
      resolve(root, 'scieng-worker.mts'),
      ...tests,
    ],
    outdir,
    outExtension: { '.js': '.mjs' },
    format: 'esm',
  }),
  build({
    ...node,
    entryPoints: [resolve(root, 'preload.mts')],
    outfile: resolve(outdir, 'preload.cjs'),
    format: 'cjs',
  }),
  build({
    bundle: true,
    platform: 'browser',
    entryPoints: [resolve(root, 'renderer.mts')],
    outfile: resolve(outdir, 'renderer.js'),
    target: 'chrome130',
    format: 'esm',
    sourcemap: true,
    minify,
    plugins: [
      {
        name: 'fourjs-loader-browser',
        setup(b) {
          b.onResolve({ filter: /^\.\/fourjs-loader\.mjs$/ }, () => ({
            path: resolve(root, 'fourjs-loader.browser.mts'),
          }));
        },
      },
    ],
  }),
  ...['index.html', 'workbench.css', 'library.css'].map((file) =>
    copyFile(resolve(root, file), resolve(outdir, file))
  ),
]);

// Emit declarations for the pure-Node public API and normalize .d.mts -> .d.ts
// so both NodeNext and Bundler consumers (plus export-lock) resolve ./dist/index.d.ts.
const tsc = fileURLToPath(new URL('./bin/tsc', import.meta.resolve('typescript/package.json')));
execFileSync(process.execPath, [tsc, '-p', resolve(root, 'tsconfig.dts.json')], {
  cwd: root,
  stdio: 'inherit',
});

for (const file of await readdir(outdir)) {
  if (!file.endsWith('.d.mts')) continue;
  const src = resolve(outdir, file);
  const dest = resolve(outdir, file.replace(/\.d\.mts$/, '.d.ts'));
  const text = (await readFile(src, 'utf8')).replace(
    /((?:from|import)\s*\(?\s*['"]\.\/[^'"]+)\.mjs(['"]\s*\)?)/g,
    '$1.js$2'
  );
  await writeFile(dest, text);
  await rm(src, { force: true });
}
