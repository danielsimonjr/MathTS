#!/usr/bin/env node
/** Preserve the declaration graph of the functions host and its CAS domain. */
import { accessSync, copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, 'dist');

// tsc mirrors both workspaces under declarations/ but does not copy input
// .d.ts files. Keep their source-relative imports and declaration maps intact.
const types = join(root, 'types');
const target = join(dist, 'declarations', 'functions', 'types');
mkdirSync(target, { recursive: true });
for (const name of readdirSync(types)) {
  if (name.endsWith('.d.ts')) copyFileSync(join(types, name), join(target, name));
}

// Public entry points keep their published paths. Both the root and the CAS
// entry resolve to the very same declarations, including class identities.
const entries = {
  index: './declarations/functions/src/index.js',
  'subpath-evaluate': './declarations/functions/src/subpath-evaluate.js',
  'cas/index': '../declarations/cas/src/domain/index.js',
  'factories/internal': '../declarations/functions/src/factories/internal.js',
  'matrix/dot-traversal': '../declarations/functions/src/matrix-functions/dot-traversal.js',
  'matrix/kron-arrays': '../declarations/functions/src/matrix-functions/kron-arrays.js',
  'statistics/ordered-reductions': '../declarations/functions/src/statistics/ordered-reductions.js',
};
for (const [entry, specifier] of Object.entries(entries)) {
  const file = join(dist, entry + '.d.ts');
  accessSync(resolve(dirname(file), specifier.replace(/\.js$/, '.d.ts')));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `export * from '${specifier}';\n`);
}
