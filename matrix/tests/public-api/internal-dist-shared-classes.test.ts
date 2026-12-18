/**
 * Guard for matrix/tsdown.config.ts: the ./internal build must import the public entry, not
 * bundle a second copy of its classes (a second DenseMatrix would break instanceof checks
 * between the two entries). The config marks an import external when it resolves to
 * src/index.ts. A miss bundles the entry again (#2757 PR #29); a false match, such as another
 * folder's './index.js', leaves an import of a file that dist does not hold (#2757 PR #30).
 * Requires the matrix build.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const internal = readFileSync(
  fileURLToPath(new URL('../../dist/internal.js', import.meta.url)),
  'utf8'
);

describe('matrix ./internal dist shares the public entry', () => {
  it('imports the public entry instead of bundling it', () => {
    expect(internal).toMatch(/from ["']\.\/index\.js["']/);
  });

  it.each(['DenseMatrix', 'SparseMatrix'])('does not define its own %s class', (name) => {
    expect(internal).not.toMatch(new RegExp(`class ${name}\\b`));
  });

  it('imports no relative module other than the public entry', () => {
    const relative = [
      ...internal.matchAll(/(?:\bfrom|\bimport\s*\(?)\s*["'](\.{1,2}\/[^"']*)["']/g),
    ].map((m) => m[1]);
    expect(relative.length).toBeGreaterThan(0);
    expect(relative.filter((specifier) => specifier !== './index.js')).toEqual([]);
  });
});
