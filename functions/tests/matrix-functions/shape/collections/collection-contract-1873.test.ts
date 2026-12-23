/**
 * Collection contract of the native API (#1873).
 *
 * Every export that takes a collection accepts an Array and a matrix, directly
 * and in an expression, and returns the kind of its input. This file lists the
 * exports, runs each fixture in five representations and compares the results.
 *
 * Fixtures: `tests/fixtures/public-api-calls.ts` and every file of
 * `tests/fixtures/collection-calls/`. Open work: every file of
 * `tests/fixtures/collection-pending/` (name -> reason). A pending name is not
 * called, because some pending calls do not return.
 *
 * The two directories are read when the test runs. A file list that the test
 * transform builds (`import.meta.glob`) stays in the module cache of vitest
 * after a file is added or deleted.
 */
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { all, create } from 'mathjs';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as native from '../../../../dist/index.js';
import { CALLS } from '../../../fixtures/public-api-calls.js';

type Call = unknown[];
type FixtureModule = {
  default: Record<string, Call[]>;
  DIMENSION_REDUCTIONS?: readonly string[];
  BOXED_SCALAR_RESULTS?: readonly string[];
  EXPRESSION_SKIP?: readonly string[];
  PER_OPERAND?: readonly string[];
};
type Lib = Record<string, unknown>;

const m = native as Lib;
const mathjs = create(all);
// Optional evidence for the declaration inventory; ordinary test runs write no artifact.
const manifestPath = process.env.NATIVE_COLLECTION_MANIFEST;
if (manifestPath) writeFileSync(manifestPath, '');
const fixtureDir = new URL('../../../fixtures/collection-calls/', import.meta.url);
const pendingDir = new URL('../../../fixtures/collection-pending/', import.meta.url);
const fixtureModules: Record<string, FixtureModule> = {};
for (const file of readdirSync(fixtureDir).sort()) {
  if (!file.endsWith('.ts')) continue;
  fixtureModules[file] = (await import(
    /* @vite-ignore */ new URL(file, fixtureDir).href
  )) as FixtureModule;
}
const pendingModules: Record<string, { default: Record<string, string> }> = {};
for (const file of readdirSync(pendingDir).sort()) {
  if (!file.endsWith('.json')) continue;
  pendingModules[file] = {
    default: JSON.parse(readFileSync(new URL(file, pendingDir), 'utf8')) as Record<string, string>,
  };
}

// Known differences remain observable. A repair removes its exact entry from the ledger.
const domainOperands = JSON.parse(
  readFileSync(
    new URL('../../../fixtures/collection-domain-operands.json', import.meta.url),
    'utf8'
  )
) as Record<string, string>;
const differences = JSON.parse(
  readFileSync(new URL('../../../fixtures/collection-differences.json', import.meta.url), 'utf8')
) as Record<string, string[]>;
const calls: Record<string, Call[]> = {};
const dimensionReductions = new Set<string>();
const boxedScalarResults = new Set<string>();
const expressionSkip = new Set<string>();
const perOperand = new Set<Call>();
/**
 * Async functions and the reason for each. `evaluate` refuses a Promise by design (a Promise is a
 * host object), so the expression form of an async function cannot return its result. The test
 * awaits the direct call and checks the settled value on every operand kind; it skips only the
 * expression check. Each entry must return a Promise, and a function that returns a Promise must
 * have an entry.
 */
const ASYNC_NO_EXPRESSION: Readonly<Record<string, string>> = {
  chiSquareTest: 'async (runs the bootstrap on workers); evaluate refuses a Promise',
};
const isPromise = (value: unknown): value is Promise<unknown> => value instanceof Promise;
for (const [name, list] of Object.entries(CALLS)) calls[name] = [...list];
for (const mod of Object.values(fixtureModules)) {
  for (const [name, list] of Object.entries(mod.default)) {
    const existing = (calls[name] ??= []);
    for (const call of list) if (!existing.includes(call)) existing.push(call);
  }
  for (const name of mod.DIMENSION_REDUCTIONS ?? []) dimensionReductions.add(name);
  for (const name of mod.BOXED_SCALAR_RESULTS ?? []) boxedScalarResults.add(name);
  for (const name of mod.EXPRESSION_SKIP ?? []) expressionSkip.add(name);
  for (const name of mod.PER_OPERAND ?? [])
    for (const call of mod.default[name] ?? []) perOperand.add(call);
}
const pending = new Map<string, string>();
for (const mod of Object.values(pendingModules)) {
  for (const [name, reason] of Object.entries(mod.default)) pending.set(name, reason);
}

const isNumberRow = (x: unknown): x is number[] =>
  Array.isArray(x) && x.length > 0 && x.every((v) => typeof v === 'number' && Number.isFinite(v));
const isTable = (x: unknown): x is number[][] =>
  Array.isArray(x) &&
  x.length > 0 &&
  x.every((row) => isNumberRow(row) && row.length === (x[0] as unknown[]).length);
const isCollection = (x: unknown): boolean => isNumberRow(x) || isTable(x);
const isNative = (x: unknown): boolean => x instanceof DenseMatrix || x instanceof SparseMatrix;
const isBoxed = (lib: object, x: unknown): boolean =>
  !isNative(x) && (Reflect.get(lib, 'isMatrix') as (v: unknown) => boolean)(x);
const fn = (lib: object, name: string) => Reflect.get(lib, name) as (...args: unknown[]) => unknown;

/** A fixture is usable when it has a numeric collection and no operand a matrix can not replace. */
const usable = (call: Call): boolean =>
  call.some(isCollection) &&
  call.every(
    (x) =>
      isCollection(x) ||
      ['number', 'string', 'boolean', 'function', 'undefined'].includes(typeof x) ||
      (typeof x === 'object' && x !== null && !Array.isArray(x) && !ArrayBuffer.isView(x))
  );

const REPRESENTATIONS = {
  'boxed dense': (lib: object, x: unknown) => (isCollection(x) ? fn(lib, 'matrix')(x) : x),
  'boxed sparse': (lib: object, x: unknown) =>
    isTable(x) ? fn(lib, 'sparse')(x) : isCollection(x) ? fn(lib, 'matrix')(x) : x,
  'native dense': (_: object, x: unknown) => (isTable(x) ? DenseMatrix.fromArray(x) : x),
  'native sparse': (_: object, x: unknown) =>
    isTable(x) ? SparseMatrix.fromDense(DenseMatrix.fromArray(x)) : x,
} as const;
type Representation = keyof typeof REPRESENTATIONS;

/** Removes every matrix class from a value. A class instance of another type becomes its class name and its text. */
function plain(value: unknown): unknown {
  if (value instanceof DenseMatrix && value.shape.length === 1) return value.toFlatArray();
  if (typeof value === 'function') return 'function';
  if (
    value &&
    typeof value === 'object' &&
    're' in value &&
    'im' in value &&
    typeof value.re === 'number' &&
    typeof value.im === 'number'
  )
    return { re: value.re, im: value.im };
  if (value === null || typeof value !== 'object') return value;
  if (ArrayBuffer.isView(value)) return Reflect.apply(Array.from, Array, [value]);
  if (Array.isArray(value)) return value.map(plain);
  const toArray = (value as { toArray?: () => unknown }).toArray;
  if (typeof toArray === 'function') return plain(toArray.call(value));
  if (Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => typeof v !== 'function')
        .map(([key, v]) => [key, plain(v)])
    );
  }
  const ctor = (value as { constructor?: { name?: string } }).constructor;
  return (ctor?.name ?? 'object') + ':' + String(value);
}

/**
 * Sparse storage and the matrix-package classes are two-dimensional: a list is one column there.
 * A boxed dense matrix has the shape of the Array result.
 */
function sameShape(result: unknown, expected: unknown, representation: Representation): unknown {
  if (representation === 'boxed dense') return result;
  const isColumn =
    Array.isArray(result) && result.every((row) => Array.isArray(row) && row.length === 1);
  const isList = Array.isArray(expected) && expected.every((v) => !Array.isArray(v));
  return isColumn && isList ? (result as unknown[][]).map((row) => row[0]) : result;
}

/**
 * True when mathjs 15.3.0 returns for the Array call and throws for the same call with its matrix
 * class. Only such a call has no matrix result to compare. A stack overflow is never accepted.
 */
function oracleRejectsMatrix(
  name: string,
  call: Call,
  representation: Representation,
  error: unknown
): boolean {
  if (error instanceof RangeError || typeof Reflect.get(mathjs, name) !== 'function') return false;
  try {
    fn(mathjs, name)(...call.map((x) => (Array.isArray(x) ? structuredClone(x) : x)));
  } catch {
    return false;
  }
  const boxed = /sparse/.test(representation) ? 'boxed sparse' : 'boxed dense';
  try {
    fn(mathjs, name)(...call.map((x) => REPRESENTATIONS[boxed](mathjs, x)));
    return false;
  } catch {
    return true;
  }
}

/**
 * Equal values of equal types. With `sparse`, a boolean equals its number and a stored 0 equals
 * a zero value of another type (`false`, a Complex zero, a Unit zero): sparse storage of mathjs
 * 15.3.0 and of MathTS holds such entries.
 */
function sameValue(a: unknown, b: unknown, sparse: boolean): boolean {
  if (sparse && a === 0 && (b === false || (typeof b === 'string' && b.endsWith(':0')))) {
    return true;
  }
  if (sparse) {
    if (typeof a === 'boolean') a = Number(a);
    if (typeof b === 'boolean') b = Number(b);
  }
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) || Number.isNaN(b)) return Number.isNaN(a) && Number.isNaN(b);
    return a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => sameValue(v, b[i], sparse));
  }
  if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every(
        (key) => Object.hasOwn(b, key) && sameValue((a as Lib)[key], (b as Lib)[key], sparse)
      )
    );
  }
  return a === b;
}

/** The kind that the result of a call must have, or `undefined` when the kind is free. */
function kindProblem(
  name: string,
  call: Call,
  representation: Representation,
  expected: unknown,
  result: unknown
): string | undefined {
  if (dimensionReductions.has(name) && typeof call[1] === 'number')
    return Array.isArray(result) ? undefined : 'direct dimension reduction must return an Array';
  if (boxedScalarResults.has(name)) {
    const expectedStorage = representation.endsWith('sparse') ? 'sparse' : 'dense';
    return isBoxed(m, result) && (result as { storage(): string }).storage() === expectedStorage
      ? undefined
      : 'typed scalar leaves require a boxed ' + expectedStorage + ' matrix';
  }
  if (representation.startsWith('native')) {
    if (!call.some(isTable)) return undefined;
    if (name === 'isPrime' || name === 'equalText' || name === 'signbit') {
      return resultKind(result) === 'boxed dense' && sameValue(plain(result), expected, false)
        ? undefined
        : 'expected a boxed dense boolean mask';
    }
    if (name === 'absArg' || name === 'mixedFractionParts') {
      return resultKind(result) === 'boxed dense' && sameValue(plain(result), expected, false)
        ? undefined
        : 'expected a boxed dense pair matrix';
    }
    if (isBoxed(m, result)) return 'returns a boxed matrix for a matrix-package class';
    if (isTable(plain(expected)) && !isNative(result)) {
      return 'returns ' + (Array.isArray(result) ? 'an Array' : typeof result) + ' for a table';
    }
    return undefined;
  }
  let oracle: unknown;
  try {
    oracle = fn(mathjs, name)(...call.map((x) => REPRESENTATIONS[representation](mathjs, x)));
  } catch {
    oracle = undefined;
  }
  const mustBeMatrix =
    oracle === undefined
      ? Array.isArray(expected) && isCollection(plain(expected))
      : isBoxed(mathjs, oracle);
  if (mustBeMatrix && !isBoxed(m, result)) return 'returns no matrix for a matrix';
  if (oracle !== undefined && isBoxed(mathjs, oracle) && isBoxed(m, result)) {
    const storage = (x: unknown) => (x as { storage(): string }).storage();
    if (storage(oracle) !== storage(result)) {
      return 'returns ' + storage(result) + ' storage; mathjs returns ' + storage(oracle);
    }
  }
  return undefined;
}

function resultKind(value: unknown): string {
  if (isNative(value)) return value instanceof SparseMatrix ? 'native sparse' : 'native dense';
  if (isBoxed(m, value)) return 'boxed ' + (value as { storage(): string }).storage();
  return Array.isArray(value) ? 'Array' : typeof value;
}

function scopedCall(lib: object, name: string, operands: Call): unknown {
  const scope = Object.fromEntries(operands.map((value, i) => ['a' + i, value]));
  const keys = Object.keys(scope);
  if (
    ['column', 'row', 'mapSlices'].includes(name) ||
    (dimensionReductions.has(name) && name !== 'median' && typeof operands[1] === 'number')
  )
    keys[1] += ' + 1';
  return fn(lib, 'evaluate')(name + '(' + keys.join(', ') + ')', scope);
}

function operandPositions(name: string, call: Call): number[][] {
  const data = call.flatMap((x, i) =>
    isCollection(x) && !(i === 1 && ['reshape', 'resize'].includes(name)) ? [i] : []
  );
  return perOperand.has(call) && data.length > 1 ? [...data.map((i) => [i]), data] : [data];
}

async function check(name: string, call: Call, positions: number[]): Promise<string[]> {
  const problems: string[] = [];
  const isAsync = Object.hasOwn(ASYNC_NO_EXPRESSION, name);
  const rawExpected = fn(m, name)(...call.map((x) => (Array.isArray(x) ? structuredClone(x) : x)));
  if (isPromise(rawExpected) && !isAsync) {
    problems.push('returns a Promise but has no ASYNC_NO_EXPRESSION entry');
  }
  const expected = await rawExpected;
  const preserve = [
    'ceil',
    'floor',
    'fix',
    'nthRoot',
    'gcd',
    'concat',
    'diff',
    'kron',
    'setCartesian',
    'setDifference',
    'setDistinct',
    'setIntersect',
    'setSymDifference',
    'setUnion',
    'compareText',
  ].includes(name);
  const denseResult =
    ['corr', 'lyap', 'pow', 'sqrtm', 'sylvester'].includes(name) ||
    (['lsolve', 'lusolve', 'usolve'].includes(name) && positions.includes(0));
  if ((preserve || denseResult) && !Array.isArray(expected)) problems.push('expected Array result');
  const explicit = perOperand.has(call);
  if (explicit && !expressionSkip.has(name) && !isAsync) {
    try {
      if (
        !sameValue(
          plain(
            scopedCall(
              m,
              name,
              call.map((x) => (Array.isArray(x) ? structuredClone(x) : x))
            )
          ),
          plain(expected),
          false
        )
      )
        problems.push('Array expression differs from direct');
    } catch (error) {
      problems.push('Array expression throws ' + String(error).slice(0, 100));
    }
  }
  for (const representation of Object.keys(REPRESENTATIONS) as Representation[]) {
    if (!explicit && representation !== 'boxed dense' && !call.some(isTable)) continue;
    const physical = call.map((x, i) =>
      explicit && positions.includes(i) && representation !== 'boxed dense' && isNumberRow(x)
        ? x.map((v) => [v])
        : x
    );
    const args = () =>
      physical.map((value, i) =>
        positions.includes(i)
          ? REPRESENTATIONS[representation](m, value)
          : Array.isArray(value)
            ? structuredClone(value)
            : value
      );
    const sparse = /sparse/.test(representation);
    let reference = expected;
    let rankSupported = true;
    if (explicit && physical.some((x, i) => x !== call[i])) {
      try {
        reference = fn(
          m,
          name
        )(...physical.map((x) => (Array.isArray(x) ? structuredClone(x) : x)));
      } catch {
        rankSupported = false;
      }
    }
    let direct: unknown;
    try {
      direct = await fn(m, name)(...args());
    } catch (error) {
      const rejects = explicit
        ? !rankSupported && !/stack|recurs/i.test(String(error))
        : oracleRejectsMatrix(name, call, representation, error);
      if (!rejects) problems.push(representation + ': direct throws ' + (error as Error).name);
      if (explicit && !rejects) {
        try {
          scopedCall(m, name, args());
        } catch (e) {
          problems.push(representation + ': expression throws ' + (e as Error).name);
        }
      } else if (explicit) {
        try {
          scopedCall(m, name, args());
          problems.push(representation + ': expression accepted a rejected rank');
        } catch {
          /* Both entry points reject this rank. */
        }
      }
      continue;
    }

    const observed = plain(direct);
    const nativeKind =
      representation.startsWith('native') && physical.some(isTable)
        ? denseResult
          ? 'native dense'
          : preserve
            ? representation
            : undefined
        : undefined;
    if (nativeKind && resultKind(direct) !== nativeKind)
      problems.push(representation + ': expected ' + nativeKind + ', got ' + resultKind(direct));
    if (
      !sameValue(sameShape(observed, plain(reference), representation), plain(reference), sparse)
    ) {
      problems.push(representation + ': value differs from the Array call');
    }
    if (explicit) {
      // Size vectors, sets of solutions and transfer-function coefficients are domain lists.
      const domainLists = ['size', 'setPowerset', 'lsolveAll', 'usolveAll', 'zpk2tf'];
      const needsMatrix =
        !domainLists.includes(name) && Array.isArray(reference) && isCollection(plain(reference));
      if (name === 'pickRandom' && Array.isArray(reference)) {
        // Counted draws take their storage from the values even when the weights are a matrix.
        const expectedKind = positions.includes(0) ? representation : 'Array';
        if (resultKind(direct) !== expectedKind)
          problems.push(
            representation + ': counted sample result family (' + resultKind(direct) + ')'
          );
      } else if (needsMatrix) {
        if (representation.startsWith('native') && !isNative(direct))
          problems.push(
            representation + ': matrix-package result family (' + resultKind(direct) + ')'
          );
        if (representation.startsWith('boxed') && !isBoxed(m, direct))
          problems.push(representation + ': boxed result family (' + resultKind(direct) + ')');
      }
    } else {
      const kind = kindProblem(name, call, representation, expected, direct);
      if (kind !== undefined) problems.push(representation + ': ' + kind);
    }
    if (expressionSkip.has(name) || isAsync) continue;
    let viaExpression: unknown;
    try {
      viaExpression = scopedCall(m, name, args());
    } catch (error) {
      problems.push(representation + ': expression throws ' + String(error).slice(0, 80));
      continue;
    }
    if (dimensionReductions.has(name) && typeof call[1] === 'number') {
      // The direct result is a rank-one Array. The corresponding expression uses
      // the existing container mapping documented in the scientific reduction audit.
      const returnsArray = name === 'median' || representation === 'native dense';
      const result = plain(viaExpression);
      const expectedShape =
        !returnsArray && sparse ? (direct as unknown[]).map((value) => [value]) : direct;
      const rightKind = returnsArray
        ? Array.isArray(viaExpression)
        : representation === 'native sparse'
          ? viaExpression instanceof SparseMatrix
          : isBoxed(m, viaExpression) &&
            (viaExpression as { storage(): string }).storage() === (sparse ? 'sparse' : 'dense');
      if (!rightKind || !sameValue(result, expectedShape, false))
        problems.push(representation + ': dimension expression result');
      continue;
    }
    if (
      (nativeKind && resultKind(viaExpression) !== nativeKind) ||
      !sameValue(
        plain(viaExpression),
        plain(direct),
        sparse &&
          name !== 'isPrime' &&
          name !== 'equalText' &&
          name !== 'signbit' &&
          name !== 'absArg' &&
          name !== 'mixedFractionParts'
      ) ||
      isNative(viaExpression) !== isNative(direct) ||
      isBoxed(m, viaExpression) !== isBoxed(m, direct)
    ) {
      problems.push(representation + ': expression result differs from the direct call');
    }
  }
  return problems;
}

/**
 * A typed function takes a collection when one of its signatures names Array or Matrix.
 * A native function without signatures takes one when mathjs 15.3.0 has such a signature.
 */
const takesCollection = (value: unknown): boolean =>
  typeof value === 'function' &&
  Object.keys((value as { signatures?: object }).signatures ?? {}).some((key) =>
    /Array|Matrix/.test(key)
  );

/** mathjs names whose only signature key is `any`: the key does not show that they take a matrix. */
const ANY_TYPED = ['clone', 'ctranspose', 'deepEqual', 'hasNumericValue'];
/**
 * The pending files and the largest number of entries of each file. A new pending file or a
 * longer file needs a change of this list. A slice that deletes its file does not change it.
 */
const PENDING_LIMITS: Record<string, number> = {
  'C04-factory-signatures': 0,
  'C05-set-functions': 0,
  'C06-compare-text': 0,
  'C07-sparse-adapter': 0,
  'mathts-only': 189,
  'not-applicable': 3,
};
const PENDING_FILES = Object.keys(PENDING_LIMITS);

const exported = Object.keys(m).sort();
const withFixture = exported.filter((name) => (calls[name] ?? []).some(usable));

describe('collection contract of the native API (#1873)', () => {
  it('has a fixture or a pending entry for every export that takes a collection', () => {
    const covered = (name: string): boolean =>
      withFixture.includes(name) || Object.hasOwn(domainOperands, name) || pending.has(name);
    // An alias (`jve` for `besselJe`) is the same function object, so the entry of one name holds.
    const coveredFunctions = new Set(exported.filter(covered).map((name) => m[name]));
    const missing = exported.filter(
      (name) =>
        (takesCollection(m[name]) ||
          takesCollection(Reflect.get(mathjs, name)) ||
          ANY_TYPED.includes(name)) &&
        !coveredFunctions.has(m[name])
    );
    expect(missing, 'no fixture and no pending entry: ' + missing.join(' ')).toEqual([]);
  });

  it('has no pending file outside the fixed list', () => {
    const files = Object.keys(pendingModules).map((path) => path.replace(/^.*\/|\.json$/g, ''));
    expect(files.filter((file) => !PENDING_FILES.includes(file))).toEqual([]);
  });

  it('has a reason for every pending entry and no file longer than its limit', () => {
    const noReason = [...pending].filter(
      ([, reason]) => typeof reason !== 'string' || reason.trim() === ''
    );
    expect(noReason.map(([name]) => name)).toEqual([]);
    const tooLong = Object.entries(pendingModules)
      .filter(
        ([file, mod]) =>
          Object.keys(mod.default).length > (PENDING_LIMITS[file.replace(/\.json$/, '')] ?? 0)
      )
      .map(([file]) => file);
    expect(tooLong).toEqual([]);
  });

  it('has no pending entry for a name that is not exported', () => {
    expect([...pending.keys()].filter((name) => !exported.includes(name))).toEqual([]);
  });

  for (const name of withFixture) {
    if (pending.has(name)) continue;
    it(name + ' verifies collection operands and result representations', async () => {
      const results = await Promise.all(
        calls[name]!.filter(usable).flatMap((call, index) =>
          operandPositions(name, call).map(async (positions) => {
            const observed = await check(name, call, positions);
            if (manifestPath) {
              appendFileSync(
                manifestPath,
                JSON.stringify({
                  name,
                  case: index + 1,
                  positions: positions.map((i) => i + 1),
                  representations:
                    perOperand.has(call) || call.some(isTable)
                      ? Object.keys(REPRESENTATIONS)
                      : ['boxed dense'],
                  expressionEligible:
                    !expressionSkip.has(name) && !Object.hasOwn(ASYNC_NO_EXPRESSION, name),
                  differences: observed,
                }) + '\n'
              );
            }
            return observed.map(
              (problem) =>
                'case ' +
                (index + 1) +
                ', operand ' +
                positions.map((i) => i + 1).join('+') +
                ': ' +
                problem
            );
          })
        )
      );
      const problems = results.flat().sort();
      expect(problems).toEqual(differences[name] ?? []);
    });
  }

  it('has a reason for every ASYNC_NO_EXPRESSION entry, and each entry returns a Promise', async () => {
    const problems: string[] = [];
    for (const [name, reason] of Object.entries(ASYNC_NO_EXPRESSION)) {
      if (reason.trim() === '') problems.push(name + ': no reason');
      const call = (calls[name] ?? []).find(usable);
      if (call === undefined) {
        problems.push(name + ': no usable fixture');
        continue;
      }
      const result = fn(m, name)(...call);
      if (!isPromise(result)) problems.push(name + ': does not return a Promise');
      await result;
    }
    expect(problems).toEqual([]);
  });
});

describe('native vector results (#2005)', () => {
  it('returns the first differences as a rank-one dense matrix', () => {
    const args = [DenseMatrix.fromArray([1, 2, 4])];
    for (const result of [fn(m, 'diff')(...args), scopedCall(m, 'diff', args)]) {
      expect(result).toBeInstanceOf(DenseMatrix);
      expect(result).toMatchObject({ shape: [2] });
      expect(plain(result)).toEqual([1, 2]);
    }
  });

  it('keeps the column count when diff removes the only row', () => {
    const row = DenseMatrix.fromArray([[1, 2, 4]]);
    for (const input of [row, SparseMatrix.fromDense(row)]) {
      for (const result of [fn(m, 'diff')(input), scopedCall(m, 'diff', [input])]) {
        expect(result).toBeInstanceOf(input.constructor);
        expect(result).toMatchObject({ rows: 0, cols: 3 });
        expect(plain(result)).toEqual([]);
      }
    }
  });

  it('preserves BigNumber entries for a scalar base and matrix of roots', () => {
    const roots = DenseMatrix.fromArray([[2, 1]]);
    for (const input of [roots, SparseMatrix.fromDense(roots)]) {
      const args = [fn(m, 'bignumber')(4), input];
      for (const result of [fn(m, 'nthRoot')(...args), scopedCall(m, 'nthRoot', args)]) {
        expect(isBoxed(m, result)).toBe(true);
        expect(plain(result)).toEqual([['BigNumber:2', 'BigNumber:4']]);
      }
    }
  });
});

describe('matrix-package arithmetic with a number (#2005)', () => {
  // For A = diag(2, 4), the two division orders are A/2 and 2 A⁻¹.
  // MathTS defines x mod 0 = x, including the two off-diagonal entries of 2 mod A.
  const expectedRows = {
    add: [
      [
        [4, 2],
        [2, 6],
      ],
      [
        [4, 2],
        [2, 6],
      ],
    ],
    subtract: [
      [
        [0, -2],
        [-2, 2],
      ],
      [
        [0, 2],
        [2, -2],
      ],
    ],
    multiply: [
      [
        [4, 0],
        [0, 8],
      ],
      [
        [4, 0],
        [0, 8],
      ],
    ],
    divide: [
      [
        [1, 0],
        [0, 2],
      ],
      [
        [1, 0],
        [0, 0.5],
      ],
    ],
    mod: [
      [
        [0, 0],
        [0, 0],
      ],
      [
        [0, 2],
        [2, 2],
      ],
    ],
  };
  for (const [name, [matrixFirst, numberFirst]] of Object.entries(expectedRows)) {
    it(name + ' preserves the matrix class and operand order', () => {
      const data = [
        [2, 0],
        [0, 4],
      ];
      const dense = DenseMatrix.fromArray(data);
      for (const matrix of [dense, SparseMatrix.fromDense(dense)]) {
        for (const scalarFirst of [false, true]) {
          const args = (operand: unknown) => (scalarFirst ? [2, operand] : [operand, 2]);
          const expected = scalarFirst ? numberFirst : matrixFirst;
          for (const result of [fn(m, name)(...args(matrix)), scopedCall(m, name, args(matrix))]) {
            expect(result).toBeInstanceOf(matrix.constructor);
            expect(sameValue(plain(result), expected, false)).toBe(true);
          }
        }
        expect(matrix.toArray()).toEqual(data);
      }
    });
  }

  it('retains rank-one and empty dense shapes, and maps implicit sparse zeros to NaN', () => {
    const vector = DenseMatrix.fromArray([2, 3]);
    expect((fn(m, 'add')(vector, 1) as DenseMatrix).shape).toEqual([2]);
    expect((fn(m, 'subtract')(DenseMatrix.zeros(0, 3), 1) as DenseMatrix).shape).toEqual([0, 3]);
    const result = fn(m, 'multiply')(SparseMatrix.zeros(1, 2), Infinity) as SparseMatrix;
    expect(result).toBeInstanceOf(SparseMatrix);
    expect(result.toArray()).toEqual([[NaN, NaN]]);
  });
});
