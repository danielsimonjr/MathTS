// Challenge pin for #2682 slice 14 (Refs #2682, Refs #1855).
// Rule 5 of functions/ARCHITECTURE.md: the native layer must not import
// factories/. Re-exporting root-level modules from native/index.ts launders
// that edge past tools/test/functions-layers.mjs, which only inspects files
// physically under functions/src/native/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const nativeDir = resolve(root, 'functions/src/native');
const factoriesDir = resolve(root, 'functions/src/factories');

function specifiers(file) {
  const src = readFileSync(file, 'utf8');
  const out = [];
  for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?from\s+'(\.[^']+)'/g)) out.push(m[1]);
  return out;
}
function toTs(from, spec) {
  const p = resolve(dirname(from), spec).replace(/\.js$/, '.ts');
  return existsSync(p) ? p : null;
}

test('native/index.ts re-exports only modules inside functions/src/native/', () => {
  const barrel = resolve(nativeDir, 'index.ts');
  const outside = specifiers(barrel)
    .map((s) => toTs(barrel, s))
    .filter((p) => p !== null && !p.startsWith(nativeDir + '/'))
    .map((p) => relative(root, p));
  assert.deepEqual([...new Set(outside)].sort(), []);
});

test('no module re-exported by native/index.ts imports functions/src/factories/ directly', () => {
  const barrel = resolve(nativeDir, 'index.ts');
  const edges = [];
  for (const mod of new Set(specifiers(barrel).map((s) => toTs(barrel, s)).filter(Boolean))) {
    for (const s of specifiers(mod)) {
      const t = toTs(mod, s);
      if (t && t.startsWith(factoriesDir + '/')) edges.push(`${relative(root, mod)} -> ${relative(root, t)}`);
    }
  }
  assert.deepEqual([...new Set(edges)].sort(), []);
});
