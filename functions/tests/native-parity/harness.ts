/**
 * Native-parity harness: mathjs 15.3.0 is the oracle at run time, the native MathTS packages
 * (`functions`, `core`, `matrix`, `expression`) are the subject. Not a test file itself: the
 * `*.test.ts` files beside it run the sweeps and gate them against `baseline/*.json`.
 *
 * Every argument is built twice from one {@link Spec}: once with the mathjs constructors (the
 * oracle) and once with the native constructors. Nothing here is random, so a run is a pure
 * function of the two libraries.
 *
 * Regenerate the baselines with `bun run --cwd functions parity:native:write` (it runs these
 * suites with `NATIVE_PARITY_WRITE=1`, which writes the JSON instead of comparing it).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import * as core from '@danielsimonjr/mathts-core';
import * as matrixPkg from '@danielsimonjr/mathts-matrix';
import * as expressionPkg from '@danielsimonjr/mathts-expression';
import * as functionsPkg from '../../src/index.js';

/** A function of unknown arity, the shape every call in the sweep goes through. */
export type AnyFn = (...args: unknown[]) => unknown;
type Ctor = new (...args: unknown[]) => unknown;

/** The mathjs oracle instance: `create(all)` with the default config. */
export const oracle = mathjs.create(mathjs.all) as unknown as Record<string, unknown>;

/** The named exports of the mathjs package (1,138 in 15.3.0). */
export const oracleExports = mathjs as unknown as Record<string, unknown>;

/** The native packages, in lookup order: a name resolves in the first that exports it. */
export const NATIVE_PACKAGES: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
  ['functions', functionsPkg as unknown as Record<string, unknown>],
  ['core', core as unknown as Record<string, unknown>],
  ['matrix', matrixPkg as unknown as Record<string, unknown>],
  ['expression', expressionPkg as unknown as Record<string, unknown>],
];

/** The merged native namespace (first package wins). */
export const native: Record<string, unknown> = (() => {
  const out: Record<string, unknown> = {};
  for (let i = NATIVE_PACKAGES.length - 1; i >= 0; i--) Object.assign(out, NATIVE_PACKAGES[i][1]);
  return out;
})();

/** The package that supplies a native name, or `undefined`. */
export function nativeOwner(name: string): string | undefined {
  for (const [pkg, ns] of NATIVE_PACKAGES) if (Object.hasOwn(ns, name)) return pkg;
  return undefined;
}

function fn(ns: Record<string, unknown>, name: string): AnyFn {
  const f = ns[name];
  if (typeof f !== 'function') throw new Error(`harness: ${name} is not a function`);
  return f as AnyFn;
}

function ctor(ns: Record<string, unknown>, name: string): Ctor {
  return fn(ns, name) as unknown as Ctor;
}

/** The constructors one side of the sweep builds its arguments with. */
export interface Lib {
  readonly side: 'mathjs' | 'native';
  readonly ns: Record<string, unknown>;
  bignumber(v: string): unknown;
  fraction(n: number, d?: number): unknown;
  complex(re: number, im: number): unknown;
  unit(text: string): unknown;
  dense(data: unknown[]): unknown;
  sparse(data: unknown[][]): unknown;
  range(start: number, end: number, step?: number): unknown;
  index(...args: unknown[]): unknown;
  parse(text: string): unknown;
  resultSet(entries: unknown[]): unknown;
  call(name: string, ...args: unknown[]): unknown;
}

function makeLib(side: 'mathjs' | 'native', ns: Record<string, unknown>): Lib {
  const RangeCtor = ctor(ns, 'Range');
  const ResultSetCtor = ctor(ns, 'ResultSet');
  return {
    side,
    ns,
    bignumber: (v) => fn(ns, 'bignumber')(v),
    fraction: (n, d) => (d === undefined ? fn(ns, 'fraction')(n) : fn(ns, 'fraction')(n, d)),
    complex: (re, im) => fn(ns, 'complex')(re, im),
    unit: (text) => fn(ns, 'unit')(text),
    dense: (data) => fn(ns, 'matrix')(data, 'dense'),
    sparse: (data) => fn(ns, 'sparse')(data),
    range: (start, end, step) => new RangeCtor(start, end, step ?? 1),
    index: (...args) => fn(ns, 'index')(...args),
    parse: (text) => fn(ns, 'parse')(text),
    resultSet: (entries) => new ResultSetCtor(entries),
    call: (name, ...args) => fn(ns, name)(...args),
  };
}

export const mathjsLib: Lib = makeLib('mathjs', oracle);
export const nativeLib: Lib = makeLib('native', native);

// ---------------------------------------------------------------------------
// Argument specs
// ---------------------------------------------------------------------------

/** One argument value, built on either side from the same recipe. */
export interface Spec {
  readonly label: string;
  make(lib: Lib): unknown;
}

const spec = (label: string, make: (lib: Lib) => unknown): Spec => ({ label, make });
const lit = (label: string, value: unknown): Spec => spec(label, () => value);

const ARR_1D = [1, 2];
const ARR_2D = [
  [1, 2],
  [3, 4],
];
const ARR_MIXED = [-1, 0.5, 3];
const ARR_DIAG = [
  [2, 0],
  [0, 2],
];
const copy = <T>(v: T): T => structuredClone(v);

/**
 * Representative values per mathjs parameter type. Index `i` of the sweep takes value
 * `i mod length` of each parameter, so the first value of every type is the "most likely
 * accepted" one (2, `[1, 2]`, `2 m`, ...), then a negative, a non-integer and zero.
 */
export const TYPE_SPECS: Readonly<Record<string, readonly Spec[]>> = {
  number: [lit('2', 2), lit('-3', -3), lit('0.5', 0.5), lit('0', 0)],
  bigint: [lit('2n', 2n), lit('-3n', -3n), lit('5n', 5n), lit('0n', 0n)],
  BigNumber: [
    spec('bn(2)', (l) => l.bignumber('2')),
    spec('bn(-3)', (l) => l.bignumber('-3')),
    spec('bn(0.5)', (l) => l.bignumber('0.5')),
    spec('bn(0)', (l) => l.bignumber('0')),
  ],
  Fraction: [
    spec('frac(2)', (l) => l.fraction(2)),
    spec('frac(-3)', (l) => l.fraction(-3)),
    spec('frac(1/2)', (l) => l.fraction(1, 2)),
    spec('frac(0)', (l) => l.fraction(0)),
  ],
  Complex: [
    spec('cx(2,1)', (l) => l.complex(2, 1)),
    spec('cx(-3,0)', (l) => l.complex(-3, 0)),
    spec('cx(0.5,-2)', (l) => l.complex(0.5, -2)),
    spec('cx(0,0)', (l) => l.complex(0, 0)),
  ],
  Unit: [
    spec('unit(2 m)', (l) => l.unit('2 m')),
    spec('unit(-3 s)', (l) => l.unit('-3 s')),
    spec('unit(0.5 kg)', (l) => l.unit('0.5 kg')),
    spec('unit(5 cm)', (l) => l.unit('5 cm')),
  ],
  string: [lit('"2"', '2'), lit('"-3"', '-3'), lit('"0.5"', '0.5'), lit('"x"', 'x')],
  boolean: [lit('true', true), lit('false', false)],
  null: [lit('null', null)],
  undefined: [lit('undefined', undefined)],
  Array: [
    spec('[1,2]', () => copy(ARR_1D)),
    spec('[[1,2],[3,4]]', () => copy(ARR_2D)),
    spec('[-1,0.5,3]', () => copy(ARR_MIXED)),
    spec('[[2,0],[0,2]]', () => copy(ARR_DIAG)),
  ],
  DenseMatrix: [
    spec('dense([1,2])', (l) => l.dense(copy(ARR_1D))),
    spec('dense([[1,2],[3,4]])', (l) => l.dense(copy(ARR_2D))),
    spec('dense([-1,0.5,3])', (l) => l.dense(copy(ARR_MIXED))),
    spec('dense([[2,0],[0,2]])', (l) => l.dense(copy(ARR_DIAG))),
  ],
  SparseMatrix: [
    spec('sparse([[1,0],[0,2]])', (l) =>
      l.sparse([
        [1, 0],
        [0, 2],
      ])
    ),
    spec('sparse([[1,2],[3,4]])', (l) => l.sparse(copy(ARR_2D))),
    spec('sparse([[0,-1],[2,0.5]])', (l) =>
      l.sparse([
        [0, -1],
        [2, 0.5],
      ])
    ),
    spec('sparse([[2,0],[0,2]])', (l) => l.sparse(copy(ARR_DIAG))),
  ],
  Matrix: [
    spec('dense([1,2])', (l) => l.dense(copy(ARR_1D))),
    spec('sparse([[1,2],[3,4]])', (l) => l.sparse(copy(ARR_2D))),
    spec('dense([-1,0.5,3])', (l) => l.dense(copy(ARR_MIXED))),
    spec('dense([[2,0],[0,2]])', (l) => l.dense(copy(ARR_DIAG))),
  ],
  Range: [spec('range(0,3)', (l) => l.range(0, 3)), spec('range(1,5,2)', (l) => l.range(1, 5, 2))],
  Index: [
    spec('index(0)', (l) => l.index(0)),
    spec('index([0,1])', (l) => l.index([0, 1])),
    spec('index(1,0)', (l) => l.index(1, 0)),
  ],
  Map: [spec('Map{a:2}', () => new Map<string, unknown>([['a', 2]]))],
  Object: [spec('{a:2}', () => ({ a: 2 })), spec('{}', () => ({}))],
  RegExp: [spec('/1/', () => /1/)],
  function: [
    spec('x=>add(x,1)', (l) => (x: unknown) => l.call('add', x, 1)),
    spec('(a,b)=>compare(a,b)', (l) => (a: unknown, b: unknown) => l.call('compare', a, b)),
  ],
  Node: [spec('parse(x^2+2x)', (l) => l.parse('x^2 + 2x')), spec('parse(2)', (l) => l.parse('2'))],
  SymbolNode: [spec('parse(x)', (l) => l.parse('x'))],
  ResultSet: [spec('ResultSet[1,2]', (l) => l.resultSet([1, 2]))],
  any: [
    lit('2', 2),
    spec('cx(2,1)', (l) => l.complex(2, 1)),
    spec('[1,2]', () => copy(ARR_1D)),
    lit('"abc"', 'abc'),
  ],
};

/** Per-type spec lists that replace {@link TYPE_SPECS} for one function. */
export type TypeOverrides = Partial<Record<string, readonly Spec[]>>;

/** The specs of one parameter (`number | BigNumber`, `...number`), interleaved, at most 6. */
export function paramSpecs(
  param: string,
  overrides: TypeOverrides = {}
): { specs: readonly Spec[]; rest: boolean } {
  const trimmed = param.trim();
  const rest = trimmed.startsWith('...');
  const members = (rest ? trimmed.slice(3) : trimmed).split('|').map((t) => t.trim());
  const lists = members.map((t) => overrides[t] ?? TYPE_SPECS[t] ?? [lit(`<${t}?>`, undefined)]);
  const out: Spec[] = [];
  const longest = Math.max(...lists.map((l) => l.length));
  for (let i = 0; i < longest && out.length < 6; i++) {
    for (const list of lists) if (i < list.length && out.length < 6) out.push(list[i]);
  }
  return { specs: out, rest };
}

/** Split a typed-function signature string into its parameters (`''` has none). */
export function splitSignature(signature: string): string[] {
  return signature.trim() === '' ? [] : signature.split(',').map((p) => p.trim());
}

function diagonal(signature: string, overrides: TypeOverrides): Spec[][] {
  const params = splitSignature(signature).map((p) => paramSpecs(p, overrides));
  if (params.length === 0) return [[]];
  const count = Math.max(...params.map((p) => p.specs.length));
  const tuples: Spec[][] = [];
  for (let i = 0; i < count; i++) {
    const tuple: Spec[] = [];
    for (const p of params) {
      const n = p.specs.length;
      tuple.push(p.specs[i % n]);
      if (p.rest) tuple.push(p.specs[(i + 1) % n]);
    }
    tuples.push(tuple);
  }
  return tuples;
}

/**
 * The argument tuples the sweep runs for one signature: the generic diagonal, plus (for a
 * function with entries in {@link ARG_OVERRIDES}) the diagonal over its domain-specific
 * values, plus any explicit tuples of {@link SIG_TUPLES}. More tuples only add coverage:
 * a signature is a gap when any tuple mathjs computes fails natively.
 */
export function tuplesFor(signature: string, name = ''): Spec[][] {
  const out = diagonal(signature, {});
  const overrides = ARG_OVERRIDES[name];
  if (overrides !== undefined) out.push(...diagonal(signature, overrides));
  out.push(...(SIG_TUPLES[name]?.[signature] ?? []));
  return out;
}

const s1 = (label: string): Spec => lit(JSON.stringify(label), label);
const units = (...texts: string[]): Spec =>
  spec(`[${texts.join(',')}]`, (l) => texts.map((t) => l.unit(t)));
const angle = (text: string): Spec => spec(`unit(${text})`, (l) => l.unit(text));
const STORAGE = [s1('dense'), s1('sparse')];
const DIM = [lit('0', 0), lit('1', 1)];
const VEC_ONLY = [spec('[1,2]', () => [1, 2]), spec('[3,4]', () => [3, 4])];
const VEC_MATRIX = [
  spec('dense([1,2])', (l) => l.dense([1, 2])),
  spec('dense([3,4])', (l) => l.dense([3, 4])),
];
const BN_DIM = [spec('bn(0)', (l) => l.bignumber('0')), spec('bn(1)', (l) => l.bignumber('1'))];
const SUM_SLICE = spec('x=>sum(x)', (l) => (x: unknown) => l.call('sum', x));
const COMPARATOR = spec(
  '(a,b)=>compare(a,b)',
  (l) => (a: unknown, b: unknown) => l.call('compare', a, b)
);
const REAL_ANY = [lit('2', 2), lit('5', 5), lit('-1', -1)];
const EXPRESSION_MATRIX = spec('dense(["2","3+1"])', (l) => l.dense(['2', '3+1']));
const UNIT_ROUNDING: TypeOverrides = {
  Array: [units('2.567 m', '3.123 m')],
  Matrix: [
    spec('dense([2.567 m,3.123 m])', (l) => l.dense([l.unit('2.567 m'), l.unit('3.123 m')])),
  ],
  Unit: [spec('unit(cm)', (l) => l.unit('cm'))],
};

/**
 * Domain-specific values for functions whose parameter types carry a meaning the generic
 * values miss (a storage format string, a dimension, an angle, a unit name, ...).
 */
export const ARG_OVERRIDES: Readonly<Record<string, TypeOverrides>> = {
  identity: { string: STORAGE },
  matrix: { string: STORAGE },
  matrixFromFunction: { string: STORAGE, Array: [spec('[2,2]', () => [2, 2])] },
  ones: { string: STORAGE },
  zeros: { string: STORAGE },
  diag: { string: STORAGE, number: DIM, BigNumber: [spec('bn(0)', (l) => l.bignumber('0'))] },
  std: {
    string: [s1('unbiased'), s1('uncorrected'), s1('biased')],
    number: DIM,
    BigNumber: [spec('bn(0)', (l) => l.bignumber('0'))],
  },
  variance: {
    string: [s1('unbiased'), s1('uncorrected'), s1('biased')],
    number: DIM,
    BigNumber: [spec('bn(0)', (l) => l.bignumber('0'))],
  },
  apply: { number: DIM, BigNumber: BN_DIM, function: [SUM_SLICE] },
  mapSlices: { number: DIM, BigNumber: BN_DIM, function: [SUM_SLICE] },
  partitionSelect: { string: [s1('asc'), s1('desc')], number: DIM, function: [COMPARATOR] },
  sort: { string: [s1('asc'), s1('desc'), s1('natural')] },
  norm: { string: [s1('fro'), s1('inf')] },
  range: { string: [s1('0:3'), s1('1:2:7')] },
  sin: { Unit: [angle('30 deg'), angle('0.5 rad')] },
  cos: { Unit: [angle('30 deg'), angle('0.5 rad')] },
  tan: { Unit: [angle('30 deg'), angle('0.5 rad')] },
  sec: { Unit: [angle('30 deg'), angle('0.5 rad')] },
  csc: { Unit: [angle('30 deg'), angle('0.5 rad')] },
  cot: { Unit: [angle('30 deg'), angle('0.5 rad')] },
  rotate: { Unit: [angle('90 deg')], Array: VEC_ONLY },
  rotationMatrix: {
    Unit: [angle('90 deg')],
    Array: [spec('[0,0,1]', () => [0, 0, 1])],
    Matrix: [spec('dense([0,0,1])', (l) => l.dense([0, 0, 1]))],
    string: STORAGE,
  },
  unit: { string: [s1('m'), s1('cm')], Unit: [spec('unit(m)', (l) => l.unit('m'))] },
  number: { string: [s1('cm'), s1('m')], Unit: [spec('unit(cm)', (l) => l.unit('cm'))] },
  toBest: {
    string: [s1('cm'), s1('km')],
    Array: [spec('["cm","km"]', () => ['cm', 'km'])],
    Unit: [spec('unit(1200 m)', (l) => l.unit('1200 m'))],
  },
  splitUnit: {
    Array: [spec('["m","cm"]', () => ['m', 'cm'])],
    Unit: [spec('unit(1.234 m)', (l) => l.unit('1.234 m'))],
  },
  to: {
    Array: [units('2 m', '3 cm')],
    DenseMatrix: [spec('dense([2 m,3 cm])', (l) => l.dense([l.unit('2 m'), l.unit('3 cm')]))],
    any: [spec('unit(cm)', (l) => l.unit('cm')), s1('mm')],
    Unit: [spec('unit(2 m)', (l) => l.unit('2 m')), spec('unit(cm)', (l) => l.unit('cm'))],
    string: [s1('cm'), s1('mm')],
  },
  round: UNIT_ROUNDING,
  ceil: UNIT_ROUNDING,
  floor: UNIT_ROUNDING,
  fix: UNIT_ROUNDING,
  evaluate: { Array: [spec('["2","3+1"]', () => ['2', '3+1'])], Matrix: [EXPRESSION_MATRIX] },
  compile: { Array: [spec('["2","3+1"]', () => ['2', '3+1'])], Matrix: [EXPRESSION_MATRIX] },
  parse: { Array: [spec('["2","3+1"]', () => ['2', '3+1'])], Matrix: [EXPRESSION_MATRIX] },
  resolve: {
    Array: [spec('[parse(x),parse(2)]', (l) => [l.parse('x'), l.parse('2')])],
    Matrix: [spec('dense([parse(x),parse(2)])', (l) => l.dense([l.parse('x'), l.parse('2')]))],
    Object: [spec('{x:3}', () => ({ x: 3 }))],
  },
  simplify: { Array: [spec('["n+n -> 2*n"]', () => ['n+n -> 2*n'])] },
  matrixFromColumns: { Array: VEC_ONLY, Matrix: VEC_MATRIX },
  matrixFromRows: { Array: VEC_ONLY, Matrix: VEC_MATRIX },
  // Real values for the variadic order statistics: the generic `any` values mix a Complex in,
  // which has no order, so the signature was never exercised (both threw).
  mad: { any: REAL_ANY },
  median: { any: REAL_ANY },
  max: { any: REAL_ANY },
  min: { any: REAL_ANY },
  // Roots without a zero: a zero root is undefined for both libraries.
  nthRoot: { SparseMatrix: [spec('sparse([[1,2],[3,4]])', (l) => l.sparse(copy(ARR_2D)))] },
  subset: { Index: [spec('index("a")', (l) => l.index('a'))] },
  help: { any: [s1('sin'), s1('add')] },
  complex: {
    Object: [
      spec('{re:1,im:2}', () => ({ re: 1, im: 2 })),
      spec('{r:1,phi:0}', () => ({ r: 1, phi: 0 })),
    ],
  },
  fraction: { Object: [spec('{n:1,d:2}', () => ({ n: 1, d: 2 }))] },
  dot: { SparseMatrix: [spec('sparse([[1],[2]])', (l) => l.sparse([[1], [2]]))] },
  intersect: {
    Array: [spec('[0,0]', () => [0, 0]), spec('[2,2]', () => [2, 2]), spec('[0,2]', () => [0, 2])],
  },
};

const A2 = spec('[[2,0],[1,2]]', () => [
  [2, 0],
  [1, 2],
]);
const U2 = spec('[[2,1],[0,2]]', () => [
  [2, 1],
  [0, 2],
]);
const B2 = spec('[1,2]', () => [1, 2]);
const dm = (s: Spec): Spec => spec(`dense(${s.label})`, (l) => l.dense(s.make(l) as unknown[]));

/** Explicit tuples for signatures the generic diagonal cannot satisfy. */
const sp = (s: Spec): Spec => spec(`sparse(${s.label})`, (l) => l.sparse(s.make(l) as unknown[][]));

function solveTuples(a: Spec): Readonly<Record<string, Spec[][]>> {
  return {
    'Array,Array': [[a, B2]],
    'Array,Matrix': [[a, dm(B2)]],
    'DenseMatrix,Array': [[dm(a), B2]],
    'DenseMatrix,Matrix': [[dm(a), dm(B2)]],
    'SparseMatrix,Array': [[sp(a), B2]],
    'SparseMatrix,Matrix': [[sp(a), dm(B2)]],
  };
}

const obj = (label: string, value: Record<string, number>): Spec =>
  spec(label, () => ({ ...value }));
const vec = (values: number[]): Spec => spec(`[${values.join(',')}]`, () => [...values]);
const DEG90 = angle('90 deg');
const valueless = (...names: string[]): Spec =>
  spec(`[${names.join(',')}]`, (l) => names.map((n) => l.unit(n)));
const TO_VALUES = units('2 m', '3 cm');
const TO_TARGETS = valueless('cm', 'mm');
const ODE_RHS = spec('(t,y)=>y', () => (_t: unknown, y: unknown) => y);
const ODE_Y0 = spec('unit(2 m)', (l) => l.unit('2 m'));

/**
 * Explicit tuples for signatures the generic diagonal cannot satisfy: arguments of the same type
 * that must differ (two points and a line, a vector and an axis), a decomposition object, and the
 * ordering and threshold of a sparse LU solve.
 */
export const SIG_TUPLES: Readonly<Record<string, Readonly<Record<string, Spec[][]>>>> = {
  lsolve: solveTuples(A2),
  lsolveAll: solveTuples(A2),
  usolve: solveTuples(U2),
  usolveAll: solveTuples(U2),
  lusolve: {
    ...solveTuples(A2),
    'Object,Array': [[spec('lup(A2)', (l) => l.call('lup', A2.make(l))), B2]],
    'Object,Matrix': [[spec('lup(A2)', (l) => l.call('lup', A2.make(l))), dm(B2)]],
    'SparseMatrix,Array,number,number': [[sp(A2), B2, lit('0', 0), lit('1', 1)]],
    'SparseMatrix,Matrix,number,number': [[sp(A2), dm(B2), lit('0', 0), lit('1', 1)]],
  },
  distance: {
    'Array,Array,Array': [[vec([1, 2]), vec([0, 0]), vec([3, 4])]],
    'Object,Object': [
      [
        obj('{pointOneX:4,pointOneY:5}', { pointOneX: 4, pointOneY: 5 }),
        obj('{pointTwoX:2,pointTwoY:7}', { pointTwoX: 2, pointTwoY: 7 }),
      ],
    ],
    'Object,Object,Object': [
      [
        obj('{pointX:1,pointY:2}', { pointX: 1, pointY: 2 }),
        obj('{lineOnePtX:0,lineOnePtY:0}', { lineOnePtX: 0, lineOnePtY: 0 }),
        obj('{lineTwoPtX:3,lineTwoPtY:4}', { lineTwoPtX: 3, lineTwoPtY: 4 }),
      ],
    ],
  },
  intersect: {
    'Array,Array,Array': [[vec([0, 0, 0]), vec([1, 1, 1]), vec([1, 1, 1, 3])]],
    'Matrix,Matrix,Matrix': [[dm(vec([0, 0, 0])), dm(vec([1, 1, 1])), dm(vec([1, 1, 1, 3]))]],
  },
  rotate: {
    'Array,Unit,Array': [[vec([1, 0, 0]), DEG90, vec([0, 0, 1])]],
    'Array,Unit,Matrix': [[vec([1, 0, 0]), DEG90, dm(vec([0, 0, 1]))]],
    'Matrix,Unit,Array': [[dm(vec([1, 0, 0])), DEG90, vec([0, 0, 1])]],
  },
  // dy/dt = y from y(0) = 2 m on [0, 1]: a quantity with a unit as the state.
  solveODE: {
    'function,Array,Unit': [[ODE_RHS, vec([0, 1]), ODE_Y0]],
    'function,Array,Unit,Object': [[ODE_RHS, vec([0, 1]), ODE_Y0, obj('{}', {})]],
    'function,Matrix,Unit': [[ODE_RHS, dm(vec([0, 1])), ODE_Y0]],
    'function,Matrix,Unit,Object': [[ODE_RHS, dm(vec([0, 1])), ODE_Y0, obj('{}', {})]],
  },
  to: {
    'Array,Array': [[TO_VALUES, TO_TARGETS]],
    'Array,DenseMatrix': [[TO_VALUES, dm(TO_TARGETS)]],
    'DenseMatrix,Array': [[dm(TO_VALUES), TO_TARGETS]],
    'DenseMatrix,DenseMatrix': [[dm(TO_VALUES), dm(TO_TARGETS)]],
    'any,Array': [[spec('unit(2 m)', (l) => l.unit('2 m')), TO_TARGETS]],
    'any,DenseMatrix': [[spec('unit(2 m)', (l) => l.unit('2 m')), dm(TO_TARGETS)]],
  },
};

// ---------------------------------------------------------------------------
// Result normalization and comparison
// ---------------------------------------------------------------------------

/** A library-independent view of a result: a kind plus a comparable value. */
export interface Norm {
  readonly k: string;
  readonly v?: unknown;
}

type Rec = Record<string | symbol, unknown>;
/** The prototype brands of the `@danielsimonjr/mathts-matrix` classes (`matrix/src/types/type-marker.ts`). */
const NATIVE_DENSE_BRAND = Symbol.for('mathts.matrix.DenseMatrix');
const NATIVE_SPARSE_BRAND = Symbol.for('mathts.matrix.SparseMatrix');
const flag = (x: Rec, name: string): boolean => x[name] === true;
const method = (x: Rec, name: string): AnyFn | undefined =>
  typeof x[name] === 'function' ? (x[name] as AnyFn).bind(x) : undefined;

function num(x: unknown): number {
  if (typeof x === 'number') return x;
  if (typeof x === 'bigint') return Number(x);
  const n = Number(String(x));
  return n;
}

/** Normalize any result (duck-typed, the same code for both libraries). */
export function normalize(x: unknown, depth = 0): Norm {
  if (depth > 6) return { k: 'deep' };
  if (x === null) return { k: 'null' };
  switch (typeof x) {
    case 'number':
      return { k: 'number', v: x };
    case 'bigint':
      return { k: 'bigint', v: x.toString() };
    case 'boolean':
    case 'string':
    case 'undefined':
      return { k: typeof x, v: x };
    case 'function':
      return { k: 'function' };
    case 'symbol':
      return { k: 'symbol' };
    default:
      break;
  }
  if (Array.isArray(x)) return { k: 'Array', v: x.map((e) => normalize(e, depth + 1)) };
  const r = x as Rec;
  if (flag(r, 'isBigNumber')) return { k: 'BigNumber', v: num(String(x)) };
  if (flag(r, 'isFraction')) return { k: 'Fraction', v: Number(method(r, 'valueOf')?.()) };
  if (flag(r, 'isComplex')) return { k: 'Complex', v: [num(r.re), num(r.im)] };
  if (flag(r, 'isUnit')) {
    const units = method(r, 'formatUnits')?.();
    return { k: 'Unit', v: [r.value == null ? null : normalize(r.value, depth + 1), units] };
  }
  if (flag(r, 'isMatrix')) {
    const storage = method(r, 'storage')?.();
    const data = method(r, 'toArray')?.() ?? method(r, 'valueOf')?.();
    return {
      k: storage === 'sparse' ? 'SparseMatrix' : 'DenseMatrix',
      v: normalize(data, depth + 1).v,
    };
  }
  // A matrix of `@danielsimonjr/mathts-matrix` (the second native matrix family, #1878): it
  // carries the package brand instead of the mathjs flags, and is compared by its entries.
  if (r[NATIVE_DENSE_BRAND] === true || r[NATIVE_SPARSE_BRAND] === true) {
    return {
      k: r[NATIVE_SPARSE_BRAND] === true ? 'SparseMatrix' : 'DenseMatrix',
      v: normalize(method(r, 'toArray')?.(), depth + 1).v,
    };
  }
  if (flag(r, 'isRange')) return { k: 'Range', v: [num(r.start), num(r.end), num(r.step)] };
  if (flag(r, 'isIndex')) return { k: 'Index', v: String(method(r, 'toString')?.()) };
  if (flag(r, 'isResultSet')) return { k: 'ResultSet', v: normalize(r.entries, depth + 1).v };
  if (flag(r, 'isNode')) {
    return { k: 'Node', v: String(method(r, 'toString')?.()).replace(/\s+/g, '') };
  }
  if (flag(r, 'isChain')) return { k: 'Chain', v: normalize(method(r, 'done')?.(), depth + 1) };
  if (flag(r, 'isHelp')) return { k: 'Help' };
  if (x instanceof Map) {
    const entries = [...x.entries()]
      .map(([key, value]) => [String(key), normalize(value, depth + 1)] as const)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return { k: 'Map', v: entries };
  }
  if (x instanceof RegExp) return { k: 'RegExp', v: String(x) };
  const proto = Object.getPrototypeOf(x) as object | null;
  if (proto === Object.prototype || proto === null) {
    const entries = Object.keys(r)
      .sort()
      .map((key) => [key, normalize(r[key], depth + 1)] as const);
    return { k: 'Object', v: entries };
  }
  const name = (proto as { constructor?: { name?: string } }).constructor?.name ?? 'object';
  return { k: `instance:${name}` };
}

const REL_TOL = 1e-9;
const ABS_TOL = 1e-12;

function numbersClose(a: number, b: number): boolean {
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.isNaN(a) && Number.isNaN(b);
  if (a === b) return true;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= Math.max(ABS_TOL, REL_TOL * Math.max(Math.abs(a), Math.abs(b)));
}

/** A kind-blind projection: matrices become arrays, every real scalar a number. */
function loose(n: Norm): unknown {
  switch (n.k) {
    case 'number':
    case 'BigNumber':
    case 'Fraction':
      return n.v;
    case 'bigint':
      return Number(n.v);
    case 'Complex': {
      const [re, im] = n.v as [number, number];
      return im === 0 ? re : [re, im];
    }
    case 'Array':
    case 'DenseMatrix':
    case 'SparseMatrix':
    case 'ResultSet':
      return (n.v as Norm[]).map(loose);
    default:
      return n;
  }
}

function deepClose(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') return numbersClose(a, b);
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((e, i) => deepClose(e, b[i]));
  }
  if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => deepClose((a as Rec)[k], (b as Rec)[k]));
  }
  return Object.is(a, b);
}

/** Equal kind and value (within tolerance). */
export function sameNorm(a: Norm, b: Norm): boolean {
  return deepClose(a, b);
}

/** Equal value, whatever the kinds. */
export function sameLooseValue(a: Norm, b: Norm): boolean {
  return deepClose(loose(a), loose(b));
}

/** The shape of a normalized result: its kind and, for collections, the length. */
function shapeOf(n: Norm): string {
  return Array.isArray(n.v) ? `${n.k}[${n.v.length}]` : n.k;
}

/** A short, stable text for a normalized result (for the baseline samples). */
export function showNorm(n: Norm): string {
  const text = JSON.stringify(n, (_k, v: unknown) =>
    typeof v === 'number' ? (Number.isFinite(v) ? Number(v.toPrecision(10)) : String(v)) : v
  );
  return text.length > 160 ? text.slice(0, 157) + '...' : text;
}

// ---------------------------------------------------------------------------
// Classification
// ---------------------------------------------------------------------------

export const CALL_CLASSES = [
  'native-missing',
  'native-throws-other',
  'value-differs',
  'kind-differs',
  'ok',
  'mathjs-throws-native-returns',
  'both-throw',
] as const;
export type CallClass = (typeof CALL_CLASSES)[number];

/** Signature class = the first class (in {@link CALL_CLASSES} order) any of its tuples had. */
export function worse(a: CallClass, b: CallClass): CallClass {
  return CALL_CLASSES.indexOf(a) <= CALL_CLASSES.indexOf(b) ? a : b;
}

type Outcome = { ok: true; value: unknown } | { ok: false; error: unknown };

function run(f: () => unknown): Outcome {
  try {
    return { ok: true, value: f() };
  } catch (error) {
    return { ok: false, error };
  }
}

const DISPATCH_MESSAGE =
  /unexpected type|Too (few|many) arguments|Cannot convert|not supported|No (matching )?signature|is not a function|expected[^,]*, actual/i;

/**
 * A native error that means "this argument type is not accepted": any `TypeError`
 * (typed-function dispatch, the scalar guards, a method missing on an unexpected
 * input) or a conversion / unsupported-type message.
 */
export function isDispatchError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  const data = (error as { data?: { category?: unknown } } | null)?.data;
  if (data !== undefined && typeof data?.category === 'string') return true;
  return error instanceof Error && DISPATCH_MESSAGE.test(error.message);
}

function errorText(error: unknown): string {
  const e = error as { name?: unknown; message?: unknown };
  const text = `${String(e?.name ?? 'Error')}: ${String(e?.message ?? error)}`;
  return text.length > 140 ? text.slice(0, 137) + '...' : text;
}

/** Functions whose result is random: only the kind and shape are compared. */
export const NONDETERMINISTIC = new Set(['random', 'randomInt', 'pickRandom']);

export interface CallResult {
  readonly cls: CallClass;
  readonly args: string;
  readonly mathjs: string;
  readonly native: string;
}

/** Run one argument tuple on both sides and classify it. */
export function classifyCall(name: string, tuple: readonly Spec[]): CallResult {
  const args = tuple.map((s) => s.label).join(', ');
  const oracleFn = oracle[name];
  const nativeFn = native[name];
  const left = run(() => (oracleFn as AnyFn)(...tuple.map((s) => s.make(mathjsLib))));
  const right =
    typeof nativeFn === 'function'
      ? run(() => (nativeFn as AnyFn)(...tuple.map((s) => s.make(nativeLib))))
      : ({ ok: false, error: new TypeError(`native ${name} does not exist`) } as Outcome);
  if (!left.ok) {
    const mathjsText = errorText(left.error);
    if (!right.ok)
      return { cls: 'both-throw', args, mathjs: mathjsText, native: errorText(right.error) };
    return {
      cls: 'mathjs-throws-native-returns',
      args,
      mathjs: mathjsText,
      native: showNorm(normalize(right.value)),
    };
  }
  const a = normalize(left.value);
  const mathjsText = showNorm(a);
  if (!right.ok) {
    const cls =
      typeof nativeFn !== 'function' || isDispatchError(right.error)
        ? 'native-missing'
        : 'native-throws-other';
    return { cls, args, mathjs: mathjsText, native: errorText(right.error) };
  }
  const b = normalize(right.value);
  const nativeText = showNorm(b);
  if (NONDETERMINISTIC.has(name)) {
    const cls = shapeOf(a) === shapeOf(b) ? 'ok' : 'kind-differs';
    return { cls, args, mathjs: mathjsText, native: nativeText };
  }
  if (sameNorm(a, b)) return { cls: 'ok', args, mathjs: mathjsText, native: nativeText };
  const cls = sameLooseValue(a, b) ? 'kind-differs' : 'value-differs';
  return { cls, args, mathjs: mathjsText, native: nativeText };
}

/** mathjs instance functions that are typed functions, with their signature strings. */
export function oracleTypedFunctions(): Array<{ name: string; signatures: string[] }> {
  const out: Array<{ name: string; signatures: string[] }> = [];
  for (const name of Object.keys(oracle).sort()) {
    const f = oracle[name];
    if (isTypedFunction(f)) {
      const table = (f as { signatures: Record<string, unknown> }).signatures;
      out.push({ name, signatures: Object.keys(table).sort() });
    }
  }
  return out;
}

/** True when a native value is a typed function (it carries a `signatures` table). */
export function isTypedFunction(value: unknown): boolean {
  const s = (value as { signatures?: unknown } | null)?.signatures;
  return typeof value === 'function' && s !== null && typeof s === 'object';
}

// ---------------------------------------------------------------------------
// Baseline files
// ---------------------------------------------------------------------------

const HERE = dirname(fileURLToPath(import.meta.url));

/** True when the run regenerates the baselines instead of gating on them. */
export const WRITE_MODE = process.env.NATIVE_PARITY_WRITE === '1';

export function baselinePath(name: string): string {
  return join(HERE, 'baseline', `${name}.json`);
}

export function readBaseline<T>(name: string): T {
  return JSON.parse(readFileSync(baselinePath(name), 'utf8')) as T;
}

export function writeBaseline(name: string, content: unknown): void {
  writeFileSync(baselinePath(name), JSON.stringify(content, null, 2) + '\n');
}

/** Stable comparison for sorting by string keys. */
export function byKey<T>(key: (t: T) => string): (a: T, b: T) => number {
  return (a, b) => {
    const ka = key(a);
    const kb = key(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  };
}

/** Count the values of one field. */
export function countBy<T>(items: readonly T[], key: (t: T) => string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of items) out[key(item)] = (out[key(item)] ?? 0) + 1;
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * The gate for one baseline: every keyed entry of the run must carry the class the baseline
 * holds, and the baseline may hold no key the run did not produce. Returns readable diffs.
 */
export function diffEntries(
  expected: ReadonlyArray<{ key: string; cls: string }>,
  actual: ReadonlyArray<{ key: string; cls: string }>,
  okClass: string
): string[] {
  const want = new Map(expected.map((e) => [e.key, e.cls]));
  const got = new Map(actual.map((e) => [e.key, e.cls]));
  const diffs: string[] = [];
  for (const [key, cls] of got) {
    const before = want.get(key) ?? okClass;
    if (before !== cls) diffs.push(`${key}: baseline ${before}, now ${cls}`);
  }
  for (const [key, cls] of want) {
    if (!got.has(key)) diffs.push(`${key}: baseline ${cls}, now ${okClass} (delete the entry)`);
  }
  return diffs.sort();
}
