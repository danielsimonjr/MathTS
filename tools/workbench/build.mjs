import { build } from 'esbuild';
import { resolve } from 'node:path';
import { copyFile, mkdir, readdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
const tests = (await readdir('.')).filter((file) => file.endsWith('.test.mts'));
const node = { bundle: true, platform: 'node', packages: 'external', target: 'node22' };

await Promise.all([
  build({
    ...node,
    entryPoints: ['main.mts', 'worker.mts', 'preview-worker.mts', ...tests],
    external: ['core', 'functions', 'expression'].map((name) =>
      resolve('../../' + name + '/dist/index.js')
    ),
    outdir: 'dist',
    outExtension: { '.js': '.mjs' },
    format: 'esm',
  }),
  build({ ...node, entryPoints: ['preload.mts'], outfile: 'dist/preload.cjs', format: 'cjs' }),
  build({
    bundle: true,
    platform: 'browser',
    entryPoints: ['renderer.mts'],
    outfile: 'dist/renderer.js',
    target: 'chrome130',
    format: 'esm',
  }),
  ...['index.html', 'workbench.css', 'library.css'].map((file) => copyFile(file, 'dist/' + file)),
]);
