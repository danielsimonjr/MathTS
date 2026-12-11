// Challenger pin for #2682 slice 10 (Refs #2682, Refs #1855): the new `cas/` layer
// must be enforced by the boundary checker, and lower layers must not import it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { VIOLATION_CATEGORIES } from './functions-layers.mjs';

const SRC = new URL('../../functions/src/', import.meta.url).pathname;

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : [];
  });
}

test('F1: checker has a rule category for imports into cas/', () => {
  assert.ok(
    VIOLATION_CATEGORIES.some((c) => /cas/i.test(c)),
    `no cas rule in ${VIOLATION_CATEGORIES.join(', ')}`
  );
});

test('F2: no non-cas module (factories category dirs included) imports cas/', () => {
  const offenders = walk(SRC)
    .filter((f) => !f.startsWith(join(SRC, 'cas')) && f !== join(SRC, 'index.ts'))
    .filter((f) => /from '(\.\.\/)+cas\//.test(readFileSync(f, 'utf8')))
    .map((f) => f.slice(SRC.length));
  assert.deepEqual(offenders, []);
});
