import * as compat from '@danielsimonjr/mathts-compat';
import { DomainError, NumericError, ParseError } from '@danielsimonjr/mathts-core/internal';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { COMPAT_INTERNAL_NAMES } from '../../../src/instance/internal-names.generated.js';
import { buildPool, sweepPool, type Lib } from '../../parity/oracle-harness/sweep.js';
import { ALL_GAPS } from '../../parity/known-gaps/index.js';

/**
 * WP9. Walk `Object.keys(compat)` minus `internal-names.generated.ts` and
 * compare each mathjs export by kind, owning constructor, `length`, and
 * `name`. Callable names go through `buildPool` / `sweepPool`.
 *
 * `default` is the instance the walk compares; it is not a mathjs export key.
 * Names MathTS adds on top of mathjs 15.3.0 stay listed so a new one fails
 * this test. Constructor identity of `Unit` and `Complex` constants differs
 * across the two packages; the walk compares the constructor name, which is
 * what both libraries report.
 */

const INTERNAL = new Set<string>(COMPAT_INTERNAL_NAMES);

/** Named exports that mathjs 15.3.0 does not have. */
const COMPAT_ONLY = [
  'BIGNUMBER_E',
  'BIGNUMBER_ONE',
  'BIGNUMBER_PI',
  'BIGNUMBER_ZERO',
  'COMPLEX_ONE',
  'COMPLEX_ZERO',
  'FRACTION_ONE',
  'FRACTION_ZERO',
  'I',
  'Infinity_',
  'NaN_',
  'compatFractionToCoreFraction',
  'compatVersion',
  'compileExpr',
  'computePool',
  'coreFractionToCompatFraction',
  'coreFractionToMathjs',
  'evaluateWithOptions',
  'isBigNumber_',
  'isCompatFractionValue',
  'isComplex_',
  'isFraction_',
  'isMathjsFraction',
  'isNumber_',
  'mathjsToCoreFraction',
  'parserWithOptions',
  'shims',
] as const;

type ExportKind = 'class' | 'function' | 'object' | 'constant';

function exportKind(name: string, value: unknown): ExportKind {
  if (typeof value === 'function') return /^[A-Z]/.test(name) ? 'class' : 'function';
  if (value !== null && typeof value === 'object') return 'object';
  return 'constant';
}

function owningConstructor(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'object' || typeof value === 'function') return value.constructor?.name;
  if (typeof value === 'number') return 'Number';
  if (typeof value === 'string') return 'String';
  if (typeof value === 'boolean') return 'Boolean';
  if (typeof value === 'bigint') return 'BigInt';
  if (typeof value === 'symbol') return 'Symbol';
  return undefined;
}

function reflection(
  name: string,
  value: unknown
): {
  kind: ExportKind;
  constructor: string | undefined;
  length: number | undefined;
  name: string | undefined;
} {
  const fn = typeof value === 'function' ? value : undefined;
  return {
    kind: exportKind(name, value),
    constructor: owningConstructor(value),
    length: fn?.length,
    name: fn?.name,
  };
}

function publicNamedExportKeys(surface: object): string[] {
  return Object.keys(surface).filter((name) => name !== 'default' && !INTERNAL.has(name));
}

/** Methods `buildPool` and `HarnessInstance` actually call. */
const HARNESS_METHODS = [
  'evaluate',
  'format',
  'typeOf',
  'complex',
  'bignumber',
  'fraction',
  'unit',
  'matrix',
  'sparse',
] as const;

function isLib(value: object): value is Lib {
  return HARNESS_METHODS.every((name) => typeof Reflect.get(value, name) === 'function');
}

function harnessLib(value: object): Lib {
  if (!isLib(value)) {
    throw new Error('named surface is missing a harness method');
  }
  return value;
}

it('matches kind, constructor, length, and name for every public named export', () => {
  const names = publicNamedExportKeys(compat);
  expect(names.filter((name) => !(name in mathjs)).sort()).toEqual([...COMPAT_ONLY]);
  const instance = mathjs.create(mathjs.all);
  const pools = [mathjs, compat, compat.default].map((surface) => buildPool(harnessLib(surface)));
  expect(pools[1]).toHaveLength(pools[0].length);
  expect(pools[2]).toHaveLength(pools[0].length);

  for (const name of names) {
    if (!(name in mathjs)) continue;
    expect(reflection(name, Reflect.get(compat, name)), name).toEqual(
      reflection(name, Reflect.get(mathjs, name))
    );
    if (!(name in compat.default) || !(name in instance)) continue;
    expect(reflection(name, Reflect.get(compat.default, name)), `default.${name}`).toEqual(
      reflection(name, Reflect.get(instance, name))
    );
  }
});

it('fails when a mathjs 15.3.0 enumerable export is missing from the walked named surface', () => {
  const walked = new Set(publicNamedExportKeys(compat));
  const missing = Object.keys(mathjs)
    .filter((name) => name !== 'default' && !INTERNAL.has(name) && !walked.has(name))
    .sort();
  expect(missing).toEqual([]);
});

it('fails when a shared named export diverges in kind, length, or name', () => {
  const add = reflection('add', mathjs.add);
  expect(add).toEqual(reflection('add', compat.add));
  expect({ ...add, length: (add.length ?? 0) + 1 }).not.toEqual(reflection('add', compat.add));
  expect({ ...add, name: 'notAdd' }).not.toEqual(reflection('add', compat.add));
  expect({ ...add, kind: 'class' as const }).not.toEqual(reflection('add', compat.add));
  expect(reflection('pi', 3)).toEqual(reflection('pi', mathjs.pi));
  expect(3).not.toBe(mathjs.pi);
});

it('matches primitive constant values on shared named exports', () => {
  for (const name of publicNamedExportKeys(compat)) {
    if (!(name in mathjs)) continue;
    const actual = Reflect.get(compat, name);
    const expected = Reflect.get(mathjs, name);
    if (
      typeof expected === 'number' ||
      typeof expected === 'string' ||
      typeof expected === 'boolean'
    ) {
      expect(actual, name).toBe(expected);
    }
  }
});

it('sweeps callable named exports against the default instance and mathjs', () => {
  const escaped = new Set<string>();
  const recordError = (surface: string, name: string, error: unknown) => {
    if (
      error instanceof DomainError ||
      error instanceof NumericError ||
      error instanceof ParseError
    ) {
      escaped.add(`${surface}.${name}: ${error.name}`);
    }
  };
  const instance = sweepPool({
    named: 'instance',
    onCompatError: (name, error) => recordError('named', name, error),
    onReferenceError: (name, error) => recordError('instance', name, error),
  });
  expect([...escaped].sort()).toEqual([]);
  expect(instance.arities.size).toBeGreaterThanOrEqual(338);
  expect([...instance.labels].sort()).toEqual([]);

  const upstream = sweepPool({ named: 'mathjs' });
  expect(upstream.arities.size).toBeGreaterThanOrEqual(275);
  expect([...upstream.labels].filter((label) => !ALL_GAPS.has(label)).sort()).toEqual([]);
}, 600_000);
