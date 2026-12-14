/**
 * Durable mathjs v15.3.0 mocha oracle harness (#1785).
 *
 * Canonical loader: `compat/scripts/oracle/mathjs-unit-oracle-loader.mjs` redirects every
 * mathjs `src/` module that the pinned tests import to `compat/dist/index.js` and
 * refuses any other one, so no mathjs code stands in for compat
 * (`mathjs-unit-oracle-loader.test.ts` pins that behaviour without the mathjs sources).
 * Redirecting only `defaultInstance.js` leaves mathjs error classes on the import path
 * and breaks `assert.throws(fn, ArgumentsError)`.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { realNode } from '../../helpers/real-node.js';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const compatRoot = join(repoRoot, 'compat');
const scripts = join(compatRoot, 'scripts', 'oracle');
const distIndex = join(compatRoot, 'dist/index.js');
const mathjsRoot = process.env.MATHJS_SOURCE_ROOT ?? '/tmp/mathjs-15.3.0';

/** The tally of the #1787 oracle manifest: every test of the 45 files passes. */
const PASSING_1787 = 996;
const PENDING_1787 = 4;

function loadManifest(name: string): {
  files: string[];
  expected: Record<string, number>;
  arithmeticOverloadBindings?: string;
} {
  return JSON.parse(readFileSync(join(scripts, name), 'utf8')) as {
    files: string[];
    expected: Record<string, number>;
  };
}

function runOracle(
  suite: 'matrix' | 'unit1784' | 'arithmetic1787' | 'algebra1790' | 'expression1786'
): ReturnType<typeof spawnSync> {
  return spawnSync(realNode(), [join(scripts, 'run-mathjs-unit-oracle.mjs'), suite], {
    cwd: repoRoot,
    env: { ...process.env, MATHTS_COMPAT_DIST: distIndex, MATHJS_SOURCE_ROOT: mathjsRoot },
    encoding: 'utf8',
    maxBuffer: 25 * 1024 * 1024,
  });
}

describe('mathjs matrix oracle harness (#1785)', () => {
  it('pins the canonical loader and matrix manifest (29 files)', () => {
    expect(readFileSync(join(scripts, 'mathjs-unit-oracle-loader.mjs'), 'utf8')).toContain(
      '/src/error/ArgumentsError.js'
    );
    const matrix = loadManifest('mathjs-matrix-oracle-files.json');
    expect(matrix.arithmeticOverloadBindings).toBe('default');
    expect(matrix.files).toHaveLength(29);
    expect(matrix.expected).toEqual({ passing: 820, pending: 4, failing: 0 });
  });

  it('keeps the pinned successful arithmetic overload witnesses on both bindings', () => {
    const groups = JSON.parse(
      readFileSync(join(scripts, 'mathjs-arithmetic-overload-witnesses.json'), 'utf8')
    ) as Record<string, Record<string, unknown>>;
    expect(
      Object.fromEntries(
        Object.entries(groups).map(([name, entries]) => [name, Object.keys(entries).length])
      )
    ).toEqual({
      add: 13,
      subtract: 13,
      gcd: 15,
    });
  });

  it('pins the unit #1784 oracle manifest (8 files, 204 passing)', () => {
    const unit = loadManifest('mathjs-unit-oracle-1784-files.json');
    expect(unit.files).toHaveLength(8);
    expect(unit.expected.passing).toBe(204);
    expect(unit.expected.failing).toBe(0);
  });

  it('pins the symbolic algebra #1790 oracle manifest (8 files, 130 passing)', () => {
    const algebra = loadManifest('mathjs-algebra-oracle-1790-files.json');
    expect(algebra.files).toHaveLength(8);
    expect(algebra.expected).toEqual({ passing: 130, pending: 1, failing: 0 });
  });

  it('pins the arithmetic and bitwise #1787 oracle manifest (45 files, none failing)', () => {
    const arithmetic = loadManifest('mathjs-arithmetic-oracle-1787-files.json');
    expect(arithmetic.arithmeticOverloadBindings).toBe('named');
    expect(arithmetic.files).toHaveLength(45);
    expect(arithmetic.files).toContain('test/unit-tests/function/arithmetic/mod.test.js');
    expect(arithmetic.expected).toEqual({
      passing: PASSING_1787,
      pending: PENDING_1787,
      failing: 0,
    });
  });

  it('pins the parser, evaluate and AST #1786 oracle manifest (33 files, none failing)', () => {
    const expression = loadManifest('mathjs-expression-oracle-1786-files.json');
    expect(expression.files).toHaveLength(33);
    expect(expression.files).toContain('test/unit-tests/expression/parse.test.js');
    expect(expression.expected).toEqual({ passing: 2279, pending: 5, failing: 0 });
  });

  const oracleReady = existsSync(distIndex) && existsSync(join(mathjsRoot, 'package.json'));

  // Full mocha replay needs mathjs *sources* (not the published npm tarball). Omit tests
  // when absent so CI skip-budget stays stable; run locally or set MATHJS_SOURCE_ROOT.
  if (oracleReady) {
    it('mocha matrix oracle (canonical loader) matches 820 / 4 pending / 0 failing', () => {
      const result = runOracle('matrix');
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    }, 120_000);

    it('mocha arithmetic and bitwise oracle (#1787, #1848 mod.test.js) passes every test', () => {
      const result = runOracle('arithmetic1787');
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    }, 120_000);

    it('mocha unit oracle (#1784) matches pinned passing tally', () => {
      const result = runOracle('unit1784');
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    }, 120_000);

    it('mocha symbolic algebra oracle (#1790) matches 130 / 1 pending / 0 failing', () => {
      const result = runOracle('algebra1790');
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    }, 180_000);

    it('mocha parser, evaluate and AST oracle (#1786) matches 2279 / 5 pending / 0 failing', () => {
      const result = runOracle('expression1786');
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    }, 300_000);
  }
});
