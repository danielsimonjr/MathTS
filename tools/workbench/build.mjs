import { build } from 'esbuild';
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { dirname, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const outdir = resolve(root, 'dist');
await mkdir(outdir, { recursive: true });
const tests = (await readdir(root))
  .filter((file) => file.endsWith('.test.mts'))
  .map((file) => resolve(root, file));

const pathKey = (file) =>
  process.platform === 'win32' ? resolve(file).toLowerCase() : resolve(file);

// Externalize local checkout builds on every platform: esbuild's `external` option
// does not match Windows drive-letter paths from `path.resolve`.
const localExternals = new Set(
  ['core', 'functions', 'expression'].map((name) =>
    pathKey(resolve(root, '..', '..', name, 'dist', 'index.js'))
  )
);
const externalizeLocal = {
  name: 'externalize-local-mathts',
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /^\.\.?\// }, (args) => {
      const target = resolve(args.resolveDir, args.path);
      if (!localExternals.has(pathKey(target))) return;
      const rel = relative(outdir, target).split(sep).join(posix.sep);
      return { path: rel.startsWith('.') ? rel : './' + rel, external: true };
    });
  },
};

const node = { bundle: true, platform: 'node', packages: 'external', target: 'node22' };

await Promise.all([
  build({
    ...node,
    entryPoints: [
      resolve(root, 'main.mts'),
      resolve(root, 'worker.mts'),
      resolve(root, 'document-worker.mts'),
      resolve(root, 'preview-worker.mts'),
      ...tests,
    ],
    plugins: [externalizeLocal],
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
  }),
  ...['index.html', 'workbench.css', 'library.css'].map((file) =>
    copyFile(resolve(root, file), resolve(outdir, file))
  ),
]);
