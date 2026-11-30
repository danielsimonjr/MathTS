/**
 * The shared parts of the #1791 / #1843 oracle tests (`linalg-oracle-1791*.test.ts`): the
 * linear algebra of the compat instance against the real mathjs 15.3.0.
 *
 * Every case runs on a mathjs instance (the oracle) and on a compat instance, and the two
 * outcomes must be the same string: the result rendered with its types and its layout (Array,
 * DenseMatrix, SparseMatrix with its values, row indices and column pointers; number,
 * BigNumber, Fraction, Complex; every number printed exactly, `-0` apart from `0`), or the
 * thrown error with its class, its `name`, its message and its own properties. No expected
 * value is typed by hand.
 *
 * `eigs` falls back to an inverse iteration from a random start for a defective eigenvalue;
 * `Math.random` is replaced by one seeded generator for both libraries, reset before every
 * call, so that the two runs draw the same numbers.
 *
 * One class of difference is not compared: the shape of `DimensionError` and `IndexError`.
 * mathjs builds them as function-style classes whose `constructor` is `RangeError` and whose
 * `message` is an own property; the compat package exports the error classes of the MathTS
 * error framework. That is the same for every compat function and belongs to the error
 * boundary of #1843; here the two are compared by `name`, message and data.
 */
import { afterAll, beforeAll, expect } from 'vitest';
import * as mathjsNamed from 'mathjs';
import * as compatNamed from '../../src/index.js';

export type Fn = (...args: unknown[]) => unknown;
/** The structural surface that this file needs from either library. */
export interface Lib {
  [name: string]: Fn;
}
export type Args = (m: Lib) => unknown[];
export interface Case {
  fn: string;
  label: string;
  args: Args;
}

// The one cast of this file: both libraries are read through the same loose surface.
export const asLib = (value: unknown): Lib => value as Lib;
export const createOracle = (config: object = {}): Lib =>
  asLib(mathjsNamed.create(mathjsNamed.all, config));
export const createCompat = (config: object = {}): Lib =>
  asLib(compatNamed.create(compatNamed.all, config));

export const oracle = createOracle();
export const compat = createCompat();

// ---------------------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------------------

export function flag(value: object, name: string): boolean {
  return Reflect.get(value, name) === true;
}

/** Renders a value with its types and its layout; numbers print exactly, so one ulp shows. */
export function render(value: unknown, depth = 0): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'number') return Object.is(value, -0) ? 'num:-0' : `num:${String(value)}`;
  if (typeof value === 'function') return 'fn';
  if (typeof value !== 'object') return `${typeof value}:${String(value)}`;
  if (Array.isArray(value)) return `[${value.map((entry) => render(entry, depth + 1)).join(',')}]`;
  if (flag(value, 'isBigNumber')) return `big:${String(value)}`;
  if (flag(value, 'isFraction')) {
    return `frac:${String(Reflect.get(value, 's'))}*${String(Reflect.get(value, 'n'))}/${String(Reflect.get(value, 'd'))}`;
  }
  if (flag(value, 'isComplex')) {
    return `complex:${render(Reflect.get(value, 're'))},${render(Reflect.get(value, 'im'))}`;
  }
  if (flag(value, 'isUnit')) return `unit:${String(value)}`;
  if (flag(value, 'isSparseMatrix')) {
    const part = (key: string): string => render(Reflect.get(value, key));
    return `Sparse(${String(Reflect.get(value, '_datatype'))}):${part('_values')}|${part('_index')}|${part('_ptr')}|${part('_size')}`;
  }
  if (flag(value, 'isMatrix')) {
    return `${String(Reflect.get(value, 'type'))}(${String(Reflect.get(value, '_datatype'))}):${render(Reflect.get(value, '_data'))}|${render(Reflect.get(value, '_size'))}`;
  }
  if (depth > 6) return 'deep';
  return `obj{${Object.keys(value)
    .map((key) => `${key}:${render(Reflect.get(value, key), depth + 1)}`)
    .join(';')}}`;
}

/** The two range errors whose class shape is the shared error class (see the file header). */
const SHARED_ERROR_DATA: Record<string, readonly string[]> = {
  DimensionError: ['actual', 'expected', 'relation'],
  IndexError: ['index', 'min', 'max'],
};

function renderError(error: Error): string {
  const shared = SHARED_ERROR_DATA[error.name];
  if (shared) {
    const data = shared.map((key) => `${key}=${render(Reflect.get(error, key))}`).join(';');
    return `throw ${error.name}|${error.message}|${data}|range:${String(error instanceof RangeError)}`;
  }
  const own = Object.keys(error)
    .sort()
    .map((key) => `${key}=${render(Reflect.get(error, key))}`)
    .join(';');
  return `throw ${error.constructor.name}|${error.name}|${error.message}|own:${own}`;
}

// One seeded generator for `Math.random`, reset before every call on either library.
let randomState = 1;
const nativeRandom = Math.random;
/** Installs the seeded `Math.random` for the test file that calls it. */
export function useSeededRandom(): void {
  beforeAll(() => {
    Math.random = () => {
      randomState = (randomState * 1103515245 + 12345) % 2147483648;
      return randomState / 2147483648;
    };
  });
  afterAll(() => {
    Math.random = nativeRandom;
  });
}

function outcome(lib: Lib, fn: string, args: Args): string {
  randomState = 1;
  try {
    return `ok ${render(lib[fn](...args(lib)))}`;
  } catch (err) {
    if (!(err instanceof Error)) return `throw non-error ${String(err)}`;
    return renderError(err);
  }
}

/** The mismatches of a case list, as readable lines (empty when every case agrees). */
export function mismatches(cases: readonly Case[], o: Lib = oracle, c: Lib = compat): string[] {
  const lines: string[] = [];
  for (const { fn, label, args } of cases) {
    const expected = outcome(o, fn, args);
    const actual = outcome(c, fn, args);
    if (expected !== actual) {
      lines.push(
        `${fn} ${label}\n  mathjs: ${expected.slice(0, 600)}\n  compat: ${actual.slice(0, 600)}`
      );
    }
  }
  return lines;
}

/** The number of calls that the test file has compared with the oracle. */
export const sweep = { comparisons: 0 };
export function expectParity(cases: readonly Case[], o?: Lib, c?: Lib): void {
  expect(cases.length).toBeGreaterThan(0);
  sweep.comparisons += cases.length;
  expect(mismatches(cases, o, c)).toEqual([]);
}

// ---------------------------------------------------------------------------------------
// Matrices
// ---------------------------------------------------------------------------------------

/** mulberry32: a fixed sequence per seed. */
function generator(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Kind = 'number' | 'big' | 'frac' | 'cplx';
export type Pair = [number, number];
export type Entry = number | Pair;
export interface Fixture {
  label: string;
  kind: Kind;
  size: number;
  data: Entry[][] | Entry[];
}

const next = generator(1791);
const int = (): number => Math.floor(next() * 19) - 9;
const real = (): number => next() * 20 - 10;
const cents = (): number => Math.round(real() * 100) / 100;
const grid = <T>(rows: number, cols: number, entry: () => T): T[][] =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, entry));

export const fixtures: Fixture[] = [];
const add = (label: string, kind: Kind, size: number, data: Entry[][] | Entry[]): void => {
  fixtures.push({ label, kind, size, data });
};

for (let n = 1; n <= 6; n++) {
  add(`int${n}`, 'number', n, grid(n, n, int));
  add(`real${n}`, 'number', n, grid(n, n, real));
  add(`big${n}`, 'big', n, grid(n, n, int));
  add(`bigreal${n}`, 'big', n, grid(n, n, cents));
  add(`frac${n}`, 'frac', n, grid(n, n, int));
  add(
    `cplx${n}`,
    'cplx',
    n,
    grid(n, n, (): Pair => [int(), int()])
  );
  add(
    `cplxreal${n}`,
    'cplx',
    n,
    grid(n, n, (): Pair => [real(), real()])
  );
  for (const [name, entry] of [
    ['sym', int],
    ['symreal', real],
  ] as const) {
    const a = grid(n, n, entry);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) a[i][j] = a[j][i];
    add(`${name}${n}`, 'number', n, a);
  }
  if (n > 1) {
    const singular = grid(n, n, int);
    singular[n - 1] = singular[0].slice();
    add(`sing${n}`, 'number', n, singular);
    const singularBig = grid(n, n, int);
    singularBig[n - 1] = singularBig[0].map((x) => 2 * x);
    add(`singbig${n}`, 'big', n, singularBig);
    const singularFraction = grid(n, n, int);
    singularFraction[n - 1] = singularFraction[0].slice();
    add(`singfrac${n}`, 'frac', n, singularFraction);
    const zeroColumn = grid(n, n, int);
    for (let i = 0; i < n; i++) zeroColumn[i][n - 1] = 0;
    add(`zerocol${n}`, 'number', n, zeroColumn);
    const jordan = grid(n, n, () => 0);
    for (let i = 0; i < n; i++) {
      jordan[i][i] = 2;
      if (i + 1 < n) jordan[i][i + 1] = 1;
    }
    add(`jordan${n}`, 'number', n, jordan);
  }
  {
    const u = grid(1, n, int)[0];
    const v = grid(1, n, int)[0];
    add(
      `rank1_${n}`,
      'number',
      n,
      u.map((x) => v.map((y) => x * y))
    );
  }
  {
    const nilpotent = grid(n, n, int);
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) nilpotent[i][j] = 0;
    add(`nil${n}`, 'number', n, nilpotent);
    const upper = grid(n, n, int);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) upper[i][j] = 0;
    add(`upper${n}`, 'number', n, upper);
    const lower = grid(n, n, int);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) lower[i][j] = 0;
    add(`lower${n}`, 'number', n, lower);
    const diagonal = grid(n, n, () => 0);
    for (let i = 0; i < n; i++) diagonal[i][i] = int() || 1;
    add(`diag${n}`, 'number', n, diagonal);
  }
  add(
    `zero${n}`,
    'number',
    n,
    grid(n, n, () => 0)
  );
  add(
    `eye${n}`,
    'number',
    n,
    grid(n, n, () => 0).map((row, i) => row.map((_, j) => (i === j ? 1 : 0)))
  );
}
export const NON_SQUARE: Pair[] = [
  [1, 2],
  [2, 1],
  [2, 3],
  [3, 2],
  [3, 5],
  [5, 3],
  [4, 6],
  [6, 4],
  [1, 6],
  [6, 1],
];
for (const [rows, cols] of NON_SQUARE) {
  const size = Math.max(rows, cols);
  add(`ns${rows}x${cols}int`, 'number', size, grid(rows, cols, int));
  add(`ns${rows}x${cols}real`, 'number', size, grid(rows, cols, real));
  add(
    `ns${rows}x${cols}cplx`,
    'cplx',
    size,
    grid(rows, cols, (): Pair => [int(), int()])
  );
  add(`ns${rows}x${cols}big`, 'big', size, grid(rows, cols, int));
  add(`ns${rows}x${cols}frac`, 'frac', size, grid(rows, cols, int));
}
add('empty[]', 'number', 0, []);
add('empty[[]]', 'number', 0, [[]]);
add('vec3', 'number', 3, [1, 2, 3]);
add('vec1', 'number', 1, [5]);

function scalar(m: Lib, kind: Kind, entry: Entry): unknown {
  if (kind === 'cplx') {
    const [re, im] = entry as Pair;
    return m.complex(re, im);
  }
  if (kind === 'big') return m.bignumber(entry);
  if (kind === 'frac') return m.fraction(entry);
  return entry;
}

export function entries(m: Lib, kind: Kind, data: Entry[][] | Entry[]): unknown[] {
  return data.map((row) =>
    Array.isArray(row) && (kind !== 'cplx' || Array.isArray(row[0]))
      ? (row as Entry[]).map((entry) => scalar(m, kind, entry))
      : scalar(m, kind, row as Entry)
  );
}

export type Form = 'arr' | 'dense' | 'sparse';
export const FORMS: Record<Form, (m: Lib, data: unknown[]) => unknown> = {
  arr: (_m, data) => data,
  dense: (m, data) => m.matrix(data),
  sparse: (m, data) => m.sparse(data),
};

/** The matrix of a fixture, in one of the three forms that a mathjs function takes. */
export const build =
  (fixture: Fixture, form: Form): ((m: Lib) => unknown) =>
  (m) =>
    FORMS[form](m, entries(m, fixture.kind, fixture.data));

export const formsOf = (fixture: Fixture): Form[] =>
  fixture.kind === 'number' ? ['arr', 'dense', 'sparse'] : ['arr', 'dense'];

/**
 * The forms for the functions whose cost grows with an iteration (eigs, schur, sqrtm, expm,
 * pinv, the 2-norm, lyap, sylvester): they get the smaller share of the sweep.
 */
export function iterativeForms(fixture: Fixture): Form[] {
  if (fixture.kind === 'number') return fixture.size <= 3 ? ['arr', 'dense', 'sparse'] : ['arr'];
  if (fixture.kind === 'cplx') return fixture.size <= 3 ? ['arr', 'dense'] : ['arr'];
  // mathjs itself needs seconds for a BigNumber or Fraction iteration on a larger matrix.
  return fixture.size <= 3 ? ['arr'] : [];
}

export function rightHandSide(fixture: Fixture): (m: Lib) => unknown[] {
  const first = fixture.data[0];
  const rows = Array.isArray(first) ? fixture.data.length : 0;
  const values = Array.from({ length: rows }, (_, i) => i + 1);
  const kind: Kind = fixture.kind === 'cplx' ? 'number' : fixture.kind;
  return (m) => entries(m, kind, values);
}

export function directCases(): Case[] {
  const cases: Case[] = [];
  for (const fixture of fixtures) {
    for (const form of formsOf(fixture)) {
      const a = build(fixture, form);
      const label = `${fixture.label}/${form}`;
      const one = (fn: string, suffix: string, rest: (m: Lib) => unknown[] = () => []): void => {
        cases.push({ fn, label: `${label}${suffix}`, args: (m) => [a(m), ...rest(m)] });
      };
      for (const fn of ['qr', 'lup', 'det', 'inv', 'trace', 'transpose', 'ctranspose']) {
        one(fn, '');
      }
      one('slu', '/1,0.001', () => [1, 0.001]);
      for (const p of [1, 'inf', 'fro']) one('norm', `/${p}`, () => [p]);
      for (const p of [-1, 0, 2, 3, 0.5]) one('pow', `/^${p}`, () => [p]);
      one('multiply', '/self', (m) => [a(m)]);
      one('multiply', '/x2', () => [2]);
      one('divide', '/self', (m) => [a(m)]);
      one('divide', '/by2', () => [2]);
      cases.push({ fn: 'divide', label: `${label}/1by`, args: (m) => [1, a(m)] });
      if (fixture.size <= 3) one('kron', '/self', (m) => [a(m)]);
      const rhs = rightHandSide(fixture);
      for (const fn of ['lusolve', 'lsolve', 'usolve', 'lsolveAll', 'usolveAll']) {
        one(fn, '/rhsArr', (m) => [rhs(m)]);
        one(fn, '/rhsCol', (m) => [m.matrix(rhs(m).map((x) => [x]))]);
      }
    }
  }
  return cases;
}

export function iterativeCases(keep: (fixture: Fixture) => boolean = () => true): Case[] {
  const cases: Case[] = [];
  for (const fixture of fixtures.filter(keep)) {
    for (const form of iterativeForms(fixture)) {
      const a = build(fixture, form);
      const label = `${fixture.label}/${form}`;
      for (const fn of ['eigs', 'schur', 'sqrtm', 'expm', 'pinv', 'norm']) {
        // A Fraction square root or QR iteration grows without bound in mathjs itself.
        if (fixture.kind === 'frac' && fixture.size > 2 && fn !== 'eigs' && fn !== 'pinv') continue;
        cases.push({ fn, label, args: (m) => [a(m)] });
      }
      cases.push({
        fn: 'eigs',
        label: `${label}/novec`,
        args: (m) => [a(m), { eigenvectors: false }],
      });
      cases.push({
        fn: 'eigs',
        label: `${label}/precision`,
        args: (m) => [a(m), { precision: 1e-6 }],
      });
      cases.push({ fn: 'eigs', label: `${label}/1e-6`, args: (m) => [a(m), 1e-6] });
      if (fixture.kind !== 'frac' || fixture.size <= 2) {
        cases.push({ fn: 'lyap', label, args: (m) => [a(m), a(m)] });
        cases.push({ fn: 'sylvester', label, args: (m) => [a(m), a(m), a(m)] });
      }
    }
  }
  return cases;
}

export const ALL_NAMES = [
  'cross',
  'ctranspose',
  'det',
  'divide',
  'dot',
  'eigs',
  'expm',
  'inv',
  'kron',
  'lsolve',
  'lsolveAll',
  'lup',
  'lusolve',
  'lyap',
  'multiply',
  'norm',
  'pinv',
  'pow',
  'qr',
  'rotate',
  'rotationMatrix',
  'schur',
  'slu',
  'sqrtm',
  'sylvester',
  'trace',
  'transpose',
  'usolve',
  'usolveAll',
];

export const TWO_BY_TWO = [
  [1, 2],
  [3, 4],
];

/** Wrong counts and wrong types of arguments, for every function. */
export function argumentCases(): Case[] {
  const cases: Case[] = [];
  for (const fn of ALL_NAMES) {
    cases.push({ fn, label: 'no argument', args: () => [] });
    cases.push({
      fn,
      label: 'four arguments',
      args: () => [TWO_BY_TWO, TWO_BY_TWO, TWO_BY_TWO, 4],
    });
    cases.push({ fn, label: 'a string', args: () => ['a'] });
    cases.push({ fn, label: 'a number', args: () => [5] });
    cases.push({ fn, label: 'a BigNumber', args: (m) => [m.bignumber(5)] });
    cases.push({ fn, label: 'a Complex', args: (m) => [m.complex(1, 2)] });
    cases.push({ fn, label: 'null', args: () => [null] });
    cases.push({ fn, label: 'undefined', args: () => [undefined] });
    cases.push({
      fn,
      label: 'a 3-D array',
      args: () => [
        [
          [
            [1, 2],
            [3, 4],
          ],
          [
            [5, 6],
            [7, 8],
          ],
        ],
      ],
    });
    cases.push({ fn, label: 'a matrix and a string', args: () => [TWO_BY_TWO, 'a'] });
  }
  return cases;
}

export function vectorCases(): Case[] {
  const cases: Case[] = [];
  const draw = generator(7);
  const component = (): number => Math.floor(draw() * 19) - 9;
  for (let k = 0; k < 12; k++) {
    const u = [component(), component(), component()];
    const v = [component(), component(), component()];
    const angle = k * 0.37;
    for (const kind of ['number', 'big', 'frac'] as const) {
      for (const form of ['arr', 'dense'] as const) {
        const A = (m: Lib): unknown => FORMS[form](m, entries(m, kind, u));
        const B = (m: Lib): unknown => FORMS[form](m, entries(m, kind, v));
        const label = `${kind}/${form}#${k}`;
        cases.push({ fn: 'cross', label, args: (m) => [A(m), B(m)] });
        cases.push({ fn: 'dot', label, args: (m) => [A(m), B(m)] });
        cases.push({ fn: 'kron', label, args: (m) => [A(m), B(m)] });
        cases.push({ fn: 'rotate', label, args: (m) => [A(m), angle, B(m)] });
        cases.push({ fn: 'rotationMatrix', label, args: (m) => [angle, B(m)] });
      }
    }
    cases.push({ fn: 'rotate', label: `2d#${k}`, args: () => [[u[0], u[1]], angle] });
    cases.push({
      fn: 'rotate',
      label: `2d matrix#${k}`,
      args: (m) => [m.matrix([u[0], u[1]]), angle],
    });
    cases.push({ fn: 'rotationMatrix', label: `2d#${k}`, args: () => [angle] });
    cases.push({
      fn: 'rotationMatrix',
      label: `BigNumber#${k}`,
      args: (m) => [m.bignumber(String(angle))],
    });
    cases.push({ fn: 'rotationMatrix', label: `sparse#${k}`, args: () => [angle, 'sparse'] });
    cases.push({ fn: 'rotationMatrix', label: `Complex#${k}`, args: (m) => [m.complex(k, 1)] });
    cases.push({ fn: 'rotationMatrix', label: `Unit#${k}`, args: (m) => [m.unit(k * 10, 'deg')] });
    cases.push({ fn: 'cross', label: `lengths differ#${k}`, args: () => [u, [1, 2]] });
    cases.push({ fn: 'dot', label: `lengths differ#${k}`, args: () => [u, [1, 2]] });
    cases.push({
      fn: 'dot',
      label: `Complex#${k}`,
      args: (m) => [
        [m.complex(u[0], u[1]), m.complex(1, 2)],
        [m.complex(v[0], v[1]), 3],
      ],
    });
    cases.push({
      fn: 'dot',
      label: `sparse#${k}`,
      args: (m) => [m.sparse(u.map((x) => [x])), m.sparse(v.map((x) => [x]))],
    });
  }
  return cases;
}
