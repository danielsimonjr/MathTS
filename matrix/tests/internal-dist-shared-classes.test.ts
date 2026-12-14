/**
 * Guard for matrix/tsdown.config.ts: the ./internal build must import the public entry, not
 * bundle a second copy of its classes (a second DenseMatrix would break instanceof checks
 * between the two entries). rolldown matches deps.neverBundle against the import string as
 * written, so code at a new folder depth that imports the entry through a path the list does
 * not name would silently bundle it again (#2757 PR #29). Requires the matrix build.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const internal = readFileSync(
  fileURLToPath(new URL('../dist/internal.js', import.meta.url)),
  'utf8'
);

describe('matrix ./internal dist shares the public entry', () => {
  it('imports the public entry instead of bundling it', () => {
    expect(internal).toMatch(/from ["']\.\/index\.js["']/);
  });

  it.each(['DenseMatrix', 'SparseMatrix'])('does not define its own %s class', (name) => {
    expect(internal).not.toMatch(new RegExp(`class ${name}\\b`));
  });
});
