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
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { all, create } from 'mathjs';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as native from '../dist/index.js';
import { CALLS } from './fixtures/public-api-calls.js';

type Call = unknown[];
type FixtureModule = {
  default: Record<string, Call[]>;
  EXPRESSION_SKIP?: readonly string[];
};
type Lib = Record<string, unknown>;

const m = native as unknown as Lib;
const mathjs = create(all) as unknown as Lib;
const fixtureDir = new URL('./fixtures/collection-calls/', import.meta.url);
const pendingDir = new URL('./fixtures/collection-pending/', import.meta.url);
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

const calls: Record<string, Call[]> = {};
const expressionSkip = new Set<string>();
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
  for (const [name, list] of Object.entries(mod.default)) (calls[name] ??= []).push(...list);
  for (const name of mod.EXPRESSION_SKIP ?? []) expressionSkip.add(name);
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
const isBoxed = (lib: Lib, x: unknown): boolean =>
  !isNative(x) && (lib.isMatrix as (v: unknown) => boolean)(x);
const fn = (lib: Lib, name: string) => lib[name] as (...args: unknown[]) => unknown;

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
  'boxed dense': (lib: Lib, x: unknown) => (isCollection(x) ? fn(lib, 'matrix')(x) : x),
  'boxed sparse': (lib: Lib, x: unknown) =>
    isTable(x) ? fn(lib, 'sparse')(x) : isCollection(x) ? fn(lib, 'matrix')(x) : x,
  'native dense': (_: Lib, x: unknown) => (isTable(x) ? DenseMatrix.fromArray(x) : x),
  'native sparse': (_: Lib, x: unknown) =>
    isTable(x) ? SparseMatrix.fromDense(DenseMatrix.fromArray(x)) : x,
} as const;
type Representation = keyof typeof REPRESENTATIONS;

/** Removes every matrix class from a value. A class instance of another type becomes its class name and its text. */
function plain(value: unknown): unknown {
  if (typeof value === 'function') return 'function';
  if (value === null || typeof value !== 'object') return value;
  if (ArrayBuffer.isView(value)) return Array.from(value as unknown as ArrayLike<number>);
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
  if (error instanceof RangeError || typeof mathjs[name] !== 'function') return false;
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
      keys.every((key) => sameValue((a as Lib)[key], (b as Lib)[key], sparse))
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
  if (representation.startsWith('native')) {
    if (!call.some(isTable)) return undefined;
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

async function check(name: string, call: Call): Promise<string[]> {
  const problems: string[] = [];
  const isAsync = Object.hasOwn(ASYNC_NO_EXPRESSION, name);
  const rawExpected = fn(m, name)(...call.map((x) => (Array.isArray(x) ? structuredClone(x) : x)));
  if (isPromise(rawExpected) && !isAsync) {
    problems.push('returns a Promise but has no ASYNC_NO_EXPRESSION entry');
  }
  const expected = await rawExpected;
  for (const representation of Object.keys(REPRESENTATIONS) as Representation[]) {
    if (representation !== 'boxed dense' && !call.some(isTable)) continue;
    const args = () => call.map((x) => REPRESENTATIONS[representation](m, x));
    const sparse = /sparse/.test(representation);
    let direct: unknown;
    try {
      direct = await fn(m, name)(...args());
    } catch (error) {
      if (!oracleRejectsMatrix(name, call, representation, error)) {
        problems.push(representation + ': throws ' + String(error).slice(0, 80));
      }
      continue;
    }
    if (
      !sameValue(sameShape(plain(direct), plain(expected), representation), plain(expected), sparse)
    ) {
      problems.push(representation + ': value differs from the Array call');
    }
    const kind = kindProblem(name, call, representation, expected, direct);
    if (kind !== undefined) problems.push(representation + ': ' + kind);
    if (expressionSkip.has(name) || isAsync) continue;
    const scope = Object.fromEntries(args().map((value, i) => ['a' + i, value]));
    let viaExpression: unknown;
    try {
      viaExpression = fn(m, 'evaluate')(name + '(' + Object.keys(scope).join(', ') + ')', scope);
    } catch (error) {
      problems.push(representation + ': expression throws ' + String(error).slice(0, 80));
      continue;
    }
    if (
      !sameValue(plain(viaExpression), plain(direct), sparse) ||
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
  'C01-exact-parts': 4,
  'C02-reduction-dimension': 4,
  'C03-type-conversion': 7,
  'C04-factory-signatures': 5,
  'C05-set-functions': 6,
  'C06-compare-text': 1,
  'C07-sparse-adapter': 9,
  'F01-fixtures-arithmetic': 28,
  'F02-fixtures-elementwise': 32,
  'F03-fixtures-matrix-functions': 40,
  'F04-fixtures-special-operands': 41,
  'Z01-open-pr-entries': 10,
  'mathts-only': 189,
  'not-applicable': 4,
};
const PENDING_FILES = Object.keys(PENDING_LIMITS);

const exported = Object.keys(m).sort();
const withFixture = exported.filter((name) => (calls[name] ?? []).some(usable));

describe('collection contract of the native API (#1873)', () => {
  it('has a fixture or a pending entry for every export that takes a collection', () => {
    const missing = exported.filter(
      (name) =>
        (takesCollection(m[name]) || takesCollection(mathjs[name]) || ANY_TYPED.includes(name)) &&
        !withFixture.includes(name) &&
        !pending.has(name)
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
    it(name + ' accepts an Array and a matrix and returns the kind of its input', async () => {
      const results = await Promise.all(
        calls[name]!.filter(usable).map((call) => check(name, call))
      );
      const problems = results.flatMap((list, i) =>
        list.map((problem) => 'fixture ' + i + ', ' + problem)
      );
      expect(problems, problems.join('; ')).toEqual([]);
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
