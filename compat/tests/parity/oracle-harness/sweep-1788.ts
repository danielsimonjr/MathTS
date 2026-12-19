import { members } from '../runtime.js';
/**
 * Case generator and outcome printer for the #1788 / #1844 differential sweep.
 *
 * Every case is a function of a library instance, so the same case runs on the real
 * mathjs 15.3.0 package (the oracle) and on compat. Nothing here holds an expected value.
 */

/** The part of a math instance that the sweep calls. */
export interface SweepLib {
  typeOf(v: unknown): string;
  format(v: unknown, o: { precision: number }): string;
  bignumber(v: unknown): unknown;
  fraction(n: unknown, d?: unknown): unknown;
  complex(re: number, im: number): unknown;
  unit(s: string): unknown;
  matrix(d: unknown, storage?: string): unknown;
  sparse(d: unknown): unknown;
  config(o?: Record<string, unknown>): Record<string, unknown>;
  [name: string]: unknown;
}

export interface SweepCase {
  label: string;
  run: (L: SweepLib) => unknown;
}

type Maker = [string, (L: SweepLib) => unknown];

function isMatrixLike(
  v: unknown
): v is { storage(): string; valueOf(): unknown; size(): number[] } {
  return (
    typeof v === 'object' &&
    v !== null &&
    (v as { isMatrix?: boolean }).isMatrix === true &&
    typeof (v as { storage?: unknown }).storage === 'function'
  );
}

/**
 * A value as text: the type of every leaf with its precision-14 format, the shape of every
 * collection, and the sign of a zero. Two values print the same text only when their types,
 * their structure and their digits agree.
 */
export function showValue(L: SweepLib, v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map((x) => showValue(L, x)).join(', ') + ']';
  if (isMatrixLike(v)) {
    const data =
      v.storage() === 'sparse'
        ? (members(v, 'toArray') as { toArray(): unknown }).toArray()
        : v.valueOf();
    return `${L.typeOf(v)}(${v.size().join('x')}) ${showValue(L, data)}`;
  }
  if (typeof v === 'number' && v === 0) return Object.is(v, -0) ? 'number -0' : 'number 0';
  if (typeof v === 'function') return 'function';
  if (typeof v === 'object' && v !== null && L.typeOf(v) === 'Object') {
    const o = v as Record<string, unknown>;
    return (
      '{' +
      Object.keys(o)
        .map((k) => `${k}: ${showValue(L, o[k])}`)
        .join(', ') +
      '}'
    );
  }
  return `${L.typeOf(v)} ${L.format(v, { precision: 14 })}`;
}

const GLOBAL_ERRORS: [string, ErrorConstructor][] = [
  ['TypeError', TypeError],
  ['RangeError', RangeError],
  ['SyntaxError', SyntaxError],
  ['ReferenceError', ReferenceError],
  ['Error', Error],
];

/**
 * The classes an error is an instance of: the three error classes of its own library
 * (`ArgumentsError`, `DimensionError`, `IndexError`) and the built-in ones. This is the
 * constructor identity that `instanceof` and `catch` code observe.
 */
export function errorClasses(L: SweepLib, err: unknown): string {
  const names: string[] = [];
  for (const name of ['ArgumentsError', 'DimensionError', 'IndexError']) {
    const cls = L[name];
    if (typeof cls === 'function' && err instanceof cls) names.push(name);
  }
  for (const [name, cls] of GLOBAL_ERRORS) if (err instanceof cls) names.push(name);
  return names.join('+');
}

/**
 * A message with the type list of a typed-function mismatch in sorted order. The list
 * `(expected: number or string or ...)` holds the same types on both sides; the order in
 * which typed-function prints them depends on its version (mathjs 15.3.0 bundles 4.2.1),
 * not on the function that was called, so the sweep compares the list as a set.
 */
export function normalizeMessage(message: string): string {
  return message.replace(
    /\(expected: ([^,)]*)/,
    (_all, list: string) => '(expected: ' + list.split(' or ').sort().join(' or ')
  );
}

/**
 * Run `run` with `Math.random` replaced by a fixed sequence. `median`, `mad` and
 * `quantileSeq` select with the quickselect of mathjs, whose pivot is `Math.random()`.
 * Among values that compare as equal (`0` and `-0`, `1` and `true`), and among the
 * values of a list that has no order, the pivot decides which value is returned and
 * which pair fails first. With the same sequence on both sides the two libraries must
 * agree on that too, which holds only when compat draws the pivots as mathjs does.
 */
export function withFixedRandom<T>(run: () => T, seed = 0x9e3779b9): T {
  const original = Math.random;
  let state = seed;
  Math.random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  try {
    return run();
  } finally {
    Math.random = original;
  }
}

/** The result of one case: the printed value, or the classes, name and message thrown. */
export function outcome(L: SweepLib, run: (L: SweepLib) => unknown): string {
  let v: unknown;
  try {
    v = withFixedRandom(() => run(L));
  } catch (e) {
    const err = e as Error;
    return `throws ${errorClasses(L, err)}/${err.name}: ${normalizeMessage(String(err.message))}`;
  }
  return showValue(L, v);
}

/** The outcome of each call of a list, so that one throw does not hide the calls after it. */
export function each(L: SweepLib, runs: (() => unknown)[]): string[] {
  return runs.map((run) => outcome(L, run));
}

function call(L: SweepLib, name: string, args: unknown[]): unknown {
  return (L[name] as (...a: unknown[]) => unknown)(...args);
}

export const RELATIONAL_NAMES = [
  'equal',
  'unequal',
  'larger',
  'largerEq',
  'smaller',
  'smallerEq',
  'compare',
  'compareNatural',
  'compareText',
  'deepEqual',
  'equalText',
] as const;

/** The seven functions of #1844 that compare within `relTol` / `absTol`. */
export const TOLERANT_NAMES = [
  'equal',
  'unequal',
  'larger',
  'largerEq',
  'smaller',
  'smallerEq',
  'compare',
] as const;

export const RELATIONAL_OPERANDS: Maker[] = [
  ['0', () => 0],
  ['-0', () => -0],
  ['1', () => 1],
  ['1+1e-13', () => 1 + 1e-13],
  ['1+1e-9', () => 1 + 1e-9],
  ['1e-16', () => 1e-16],
  ['2.5', () => 2.5],
  ['-3', () => -3],
  ['Infinity', () => Infinity],
  ['-Infinity', () => -Infinity],
  ['NaN', () => NaN],
  ['0n', () => 0n],
  ['2n', () => 2n],
  ['-3n', () => -3n],
  ['bn 1', (L) => L.bignumber(1)],
  ['bn 1+1e-13', (L) => L.bignumber('1.0000000000001')],
  ['bn 2.5', (L) => L.bignumber('2.5')],
  ['bn -3', (L) => L.bignumber(-3)],
  ['bn Infinity', (L) => L.bignumber(Infinity)],
  ['bn NaN', (L) => L.bignumber(NaN)],
  ['frac 1/3', (L) => L.fraction(1, 3)],
  ['frac 5/2', (L) => L.fraction(5, 2)],
  ['frac 1', (L) => L.fraction(1)],
  ['complex 1+2i', (L) => L.complex(1, 2)],
  ['complex 1+0i', (L) => L.complex(1, 0)],
  ['complex 1+1e-13i', (L) => L.complex(1 + 1e-13, 1e-17)],
  ['unit 5 cm', (L) => L.unit('5 cm')],
  ['unit 2 inch', (L) => L.unit('2 inch')],
  ['unit 0.05 m', (L) => L.unit('0.05 m')],
  ['unit 1 kg', (L) => L.unit('1 kg')],
  ["'2'", () => '2'],
  ["'2.5'", () => '2.5'],
  ["'abc'", () => 'abc'],
  ["'ABC'", () => 'ABC'],
  ["''", () => ''],
  ['true', () => true],
  ['false', () => false],
  ['null', () => null],
  ['undefined', () => undefined],
  ['[1, 2]', () => [1, 2]],
  ['[1+1e-13, 2]', () => [1 + 1e-13, 2]],
  ["['a', 'b']", () => ['a', 'b']],
  [
    '[[1, 2], [3, 4]]',
    () => [
      [1, 2],
      [3, 4],
    ],
  ],
  ['[]', () => []],
  ['[NaN, 1]', () => [NaN, 1]],
  ['dense [1, 2]', (L) => L.matrix([1, 2])],
  [
    'dense [[1, 0], [0, 2]]',
    (L) =>
      L.matrix([
        [1, 0],
        [0, 2],
      ]),
  ],
  [
    'sparse [[1, 0], [0, 2]]',
    (L) =>
      L.sparse([
        [1, 0],
        [0, 2],
      ]),
  ],
  [
    'sparse [[1, 2], [3, 4]]',
    (L) =>
      L.sparse([
        [1, 2],
        [3, 4],
      ]),
  ],
  ['[bn 1, bn 2]', (L) => [L.bignumber(1), L.bignumber(2)]],
  ['[frac 1/3, frac 5/2]', (L) => [L.fraction(1, 3), L.fraction(5, 2)]],
  ['{a: 1}', () => ({ a: 1 })],
];

/** Every ordered pair of operands for every relational function, and the wrong arities. */
export function relationalCases(): SweepCase[] {
  const cases: SweepCase[] = [];
  for (const name of RELATIONAL_NAMES) {
    for (const [la, a] of RELATIONAL_OPERANDS) {
      for (const [lb, b] of RELATIONAL_OPERANDS) {
        cases.push({ label: `${name}(${la}, ${lb})`, run: (L) => call(L, name, [a(L), b(L)]) });
      }
    }
    cases.push({ label: `${name}()`, run: (L) => call(L, name, []) });
    cases.push({ label: `${name}(1)`, run: (L) => call(L, name, [1]) });
    cases.push({ label: `${name}('a')`, run: (L) => call(L, name, ['a']) });
    cases.push({ label: `${name}(1, 2, 3)`, run: (L) => call(L, name, [1, 2, 3]) });
    cases.push({ label: `${name}('a', 'b', 'c')`, run: (L) => call(L, name, ['a', 'b', 'c']) });
  }
  return cases;
}

/** Pairs that differ by less than, about, and more than a tolerance of 1e-6. */
export const NEAR_PAIRS: [string, (L: SweepLib) => [unknown, unknown]][] = [
  ['number 1+1e-9, 1', () => [1 + 1e-9, 1]],
  ['number 1, 1+1e-9', () => [1, 1 + 1e-9]],
  ['number 1+1e-4, 1', () => [1 + 1e-4, 1]],
  ['number 1, 1+1e-4', () => [1, 1 + 1e-4]],
  ['number 1e-10, 0', () => [1e-10, 0]],
  ['number 0, 1e-10', () => [0, 1e-10]],
  ['number 1e-7, 0', () => [1e-7, 0]],
  ['number -1-1e-9, -1', () => [-1 - 1e-9, -1]],
  ['number 1e20+1e12, 1e20', () => [1e20 + 1e12, 1e20]],
  ['number NaN, 1', () => [NaN, 1]],
  ['number Infinity, 1e308', () => [Infinity, 1e308]],
  ['BigNumber 1.000000001, 1', (L) => [L.bignumber('1.000000001'), L.bignumber(1)]],
  ['BigNumber 1, 1.000000001', (L) => [L.bignumber(1), L.bignumber('1.000000001')]],
  ['BigNumber 1.0001, 1', (L) => [L.bignumber('1.0001'), L.bignumber(1)]],
  ['BigNumber 1e-10, 0', (L) => [L.bignumber('1e-10'), L.bignumber(0)]],
  ['BigNumber 1, number 1.000001', (L) => [L.bignumber(1), 1.0000001]],
  ['number 1.0000001, BigNumber 1', (L) => [1.0000001, L.bignumber(1)]],
  ['Fraction 1000000001/1000000000, 1', (L) => [L.fraction(1000000001, 1000000000), L.fraction(1)]],
  ['Fraction 1, 1000000001/1000000000', (L) => [L.fraction(1), L.fraction(1000000001, 1000000000)]],
  ['Fraction, number', (L) => [L.fraction(1, 2), 0.5000000001]],
  ['Complex re', (L) => [L.complex(1 + 1e-9, 2), L.complex(1, 2)]],
  ['Complex im', (L) => [L.complex(1, 2), L.complex(1, 2 + 1e-9)]],
  ['Complex far', (L) => [L.complex(1, 2), L.complex(1, 2.001)]],
  ['Complex, number', (L) => [L.complex(1 + 1e-9, 0), 1]],
  ['bigint, number', () => [1n, 1 + 1e-9]],
  ['number, bigint', () => [1 + 1e-9, 1n]],
  ['bigint, bigint', () => [3n, 2n]],
  ['string, number', () => ['1.000000001', 1]],
  ['boolean, number', () => [true, 1 + 1e-9]],
  ['Unit, Unit', (L) => [L.unit('1.000000001 m'), L.unit('100 cm')]],
  [
    'Array, Array',
    () => [
      [1 + 1e-9, 2, 3],
      [1, 2 + 1e-9, 3.1],
    ],
  ],
  ['Array, number', () => [[1 + 1e-9, 1 - 1e-9, 2], 1]],
  ['number, Array', () => [1, [1 + 1e-9, 1 - 1e-9, 2]]],
  ['nested Array', () => [[[1 + 1e-9, 2]], [[1, 2]]]],
  ['dense, dense', (L) => [L.matrix([1 + 1e-9, 2]), L.matrix([1, 2 - 1e-9])]],
  ['dense, number', (L) => [L.matrix([1 + 1e-9, 2]), 1]],
  ['dense, Array', (L) => [L.matrix([1 + 1e-9, 2]), [1, 2]]],
  [
    'sparse, sparse',
    (L) => [
      L.sparse([
        [1 + 1e-9, 0],
        [0, 2],
      ]),
      L.sparse([
        [1, 0],
        [1e-10, 2],
      ]),
    ],
  ],
  [
    'sparse, dense',
    (L) => [
      L.sparse([
        [1 + 1e-9, 0],
        [0, 2],
      ]),
      L.matrix([
        [1, 0],
        [1e-10, 2],
      ]),
    ],
  ],
  [
    'sparse, number',
    (L) => [
      L.sparse([
        [1 + 1e-9, 0],
        [0, 2],
      ]),
      1,
    ],
  ],
  ['BigNumber Array', (L) => [[L.bignumber('1.000000001')], [L.bignumber(1)]]],
  ['BigNumber dense', (L) => [L.matrix([L.bignumber('1.000000001')]), L.matrix([L.bignumber(1)])]],
  ['Complex Array', (L) => [[L.complex(1 + 1e-9, 2)], [L.complex(1, 2)]]],
];

export const STATISTICS_NAMES = [
  'min',
  'max',
  'mean',
  'median',
  'mode',
  'prod',
  'sum',
  'std',
  'variance',
  'mad',
  'cumsum',
] as const;

const STAT_COLLECTIONS: Maker[] = [
  ['[2, 4, 4, 9]', () => [2, 4, 4, 9]],
  ['[3]', () => [3]],
  ['[]', () => []],
  ['[[]]', () => [[]]],
  ['[1, NaN, 3]', () => [1, NaN, 3]],
  ['[NaN]', () => [NaN]],
  ['[-0, 0]', () => [-0, 0]],
  ['[0, -0]', () => [0, -0]],
  ['[Infinity, 1, -Infinity]', () => [Infinity, 1, -Infinity]],
  ['[1e308, 1e308]', () => [1e308, 1e308]],
  [
    '[[1, 2, 3], [4, 5, 9]]',
    () => [
      [1, 2, 3],
      [4, 5, 9],
    ],
  ],
  [
    '[[1, 2], [3, 4], [5, 7]]',
    () => [
      [1, 2],
      [3, 4],
      [5, 7],
    ],
  ],
  [
    '[[[1, 2], [3, 4]], [[5, 6], [7, 9]]]',
    () => [
      [
        [1, 2],
        [3, 4],
      ],
      [
        [5, 6],
        [7, 9],
      ],
    ],
  ],
  ['[2n, 4n, 7n]', () => [2n, 4n, 7n]],
  ['[2n, 5n]', () => [2n, 5n]],
  ['[1n, 2.5]', () => [1n, 2.5]],
  ['[bn 2, bn 4, bn 9]', (L) => [L.bignumber(2), L.bignumber(4), L.bignumber(9)]],
  ['[bn 2, bn 5]', (L) => [L.bignumber(2), L.bignumber(5)]],
  ['[bn 1, 2]', (L) => [L.bignumber(1), 2]],
  ['[bn NaN, bn 1]', (L) => [L.bignumber(NaN), L.bignumber(1)]],
  ['[frac 1/3, frac 1/2]', (L) => [L.fraction(1, 3), L.fraction(1, 2)]],
  ['[frac 1/3, frac 1/2, frac 5/2]', (L) => [L.fraction(1, 3), L.fraction(1, 2), L.fraction(5, 2)]],
  ['[frac 1/2, 2]', (L) => [L.fraction(1, 2), 2]],
  ['[complex 1+2i, complex 3-1i]', (L) => [L.complex(1, 2), L.complex(3, -1)]],
  ['[complex 1+2i, 3]', (L) => [L.complex(1, 2), 3]],
  ['[5 cm, 2 inch, 1 m]', (L) => [L.unit('5 cm'), L.unit('2 inch'), L.unit('1 m')]],
  ['[5 cm, 1 kg]', (L) => [L.unit('5 cm'), L.unit('1 kg')]],
  ['[5 cm, 3]', (L) => [L.unit('5 cm'), 3]],
  ["['2', '4', '9']", () => ['2', '4', '9']],
  ["['2', 3]", () => ['2', 3]],
  ["['a', 'b']", () => ['a', 'b']],
  ["['2', 'b']", () => ['2', 'b']],
  ['[true, false, true]', () => [true, false, true]],
  ['[1, true]', () => [1, true]],
  ['[null, 1]', () => [null, 1]],
  ['[undefined, 1]', () => [undefined, 1]],
  ['[{a: 1}, 1]', () => [{ a: 1 }, 1]],
  ['[1, [2, 3]]', () => [1, [2, 3]]],
  ['[1, 1, 2, 2, 3]', () => [1, 1, 2, 2, 3]],
  ['dense [2, 4, 9]', (L) => L.matrix([2, 4, 9])],
  [
    'dense [[1, 2, 3], [4, 5, 9]]',
    (L) =>
      L.matrix([
        [1, 2, 3],
        [4, 5, 9],
      ]),
  ],
  ['dense []', (L) => L.matrix([])],
  [
    'sparse [[1, 0, 3], [0, 5, 9]]',
    (L) =>
      L.sparse([
        [1, 0, 3],
        [0, 5, 9],
      ]),
  ],
  ['dense [bn 2, bn 5]', (L) => L.matrix([L.bignumber(2), L.bignumber(5)])],
];

const STAT_SECOND: Maker[] = [
  ['0', () => 0],
  ['1', () => 1],
  ['2', () => 2],
  ['-1', () => -1],
  ['1.5', () => 1.5],
  ['bn 0', (L) => L.bignumber(0)],
  ['bn 1', (L) => L.bignumber(1)],
  ['1n', () => 1n],
  ["'unbiased'", () => 'unbiased'],
  ["'uncorrected'", () => 'uncorrected'],
  ["'biased'", () => 'biased'],
  ["'foo'", () => 'foo'],
  ['true', () => true],
  ['null', () => null],
  ['[1, 2]', () => [1, 2]],
];

const STAT_SCALAR_LISTS: [string, (L: SweepLib) => unknown[]][] = [
  ['', () => []],
  ['2', () => [2]],
  ['2, 4, 9', () => [2, 4, 9]],
  ['1, NaN', () => [1, NaN]],
  ['2n, 5n', () => [2n, 5n]],
  ['bn 2, bn 5', (L) => [L.bignumber(2), L.bignumber(5)]],
  ['bn 2, 5', (L) => [L.bignumber(2), 5]],
  ['frac 1/3, frac 1/2', (L) => [L.fraction(1, 3), L.fraction(1, 2)]],
  ['frac 1/3, 2', (L) => [L.fraction(1, 3), 2]],
  ['complex 1+2i, 3', (L) => [L.complex(1, 2), 3]],
  ['5 cm, 2 inch', (L) => [L.unit('5 cm'), L.unit('2 inch')]],
  ['5 cm, 1 kg', (L) => [L.unit('5 cm'), L.unit('1 kg')]],
  ["'2', '5'", () => ['2', '5']],
  ["'a', 'b'", () => ['a', 'b']],
  ["'a'", () => ['a']],
  ['true, false', () => [true, false]],
  ['null', () => [null]],
  ['undefined', () => [undefined]],
  ['{}', () => [{}]],
  ['new Date(0)', () => [new Date(0)]],
  [
    '[1, 2], [3, 4]',
    () => [
      [1, 2],
      [3, 4],
    ],
  ],
  ['1, 2, 3, 4', () => [1, 2, 3, 4]],
];

/** Statistics over collections, collection plus a second argument, and scalar lists. */
export function statisticsCases(): SweepCase[] {
  const cases: SweepCase[] = [];
  for (const name of STATISTICS_NAMES) {
    for (const [lc, c] of STAT_COLLECTIONS) {
      cases.push({ label: `${name}(${lc})`, run: (L) => call(L, name, [c(L)]) });
      for (const [ls, s] of STAT_SECOND) {
        cases.push({
          label: `${name}(${lc}, ${ls})`,
          run: (L) => call(L, name, [c(L), s(L)]),
        });
      }
    }
    for (const [ll, list] of STAT_SCALAR_LISTS) {
      cases.push({ label: `${name}(${ll})`, run: (L) => call(L, name, list(L)) });
    }
  }
  // std / variance: the three-argument forms (collection, dimension, normalization).
  for (const name of ['std', 'variance'] as const) {
    for (const [lc, c] of STAT_COLLECTIONS) {
      for (const dim of [0, 1, 2, -1]) {
        for (const norm of ['unbiased', 'uncorrected', 'biased', 'foo']) {
          cases.push({
            label: `${name}(${lc}, ${dim}, '${norm}')`,
            run: (L) => call(L, name, [c(L), dim, norm]),
          });
        }
      }
    }
  }
  // quantileSeq: probabilities, sorted flag, dimension.
  const probs: Maker[] = [
    ['0', () => 0],
    ['0.25', () => 0.25],
    ['0.5', () => 0.5],
    ['1', () => 1],
    ['1.5', () => 1.5],
    ['-0.1', () => -0.1],
    ['2', () => 2],
    ['bn 0.3', (L) => L.bignumber('0.3')],
    ['[0.25, 0.75]', () => [0.25, 0.75]],
    ['[bn 0.5]', (L) => [L.bignumber('0.5')]],
    ['[]', () => []],
    ["'a'", () => 'a'],
    ['NaN', () => NaN],
  ];
  for (const [lc, c] of STAT_COLLECTIONS) {
    cases.push({ label: `quantileSeq(${lc})`, run: (L) => call(L, 'quantileSeq', [c(L)]) });
    for (const [lp, p] of probs) {
      cases.push({
        label: `quantileSeq(${lc}, ${lp})`,
        run: (L) => call(L, 'quantileSeq', [c(L), p(L)]),
      });
      cases.push({
        label: `quantileSeq(${lc}, ${lp}, true)`,
        run: (L) => call(L, 'quantileSeq', [c(L), p(L), true]),
      });
      for (const dim of [0, 1, 2, -1]) {
        cases.push({
          label: `quantileSeq(${lc}, ${lp}, ${dim})`,
          run: (L) => call(L, 'quantileSeq', [c(L), p(L), dim]),
        });
        cases.push({
          label: `quantileSeq(${lc}, ${lp}, false, ${dim})`,
          run: (L) => call(L, 'quantileSeq', [c(L), p(L), false, dim]),
        });
      }
    }
  }
  cases.push({ label: 'quantileSeq()', run: (L) => call(L, 'quantileSeq', []) });
  cases.push({ label: 'quantileSeq(1, 0.5)', run: (L) => call(L, 'quantileSeq', [1, 0.5]) });
  // corr: pairs of collections.
  for (const [la, a] of STAT_COLLECTIONS) {
    for (const [lb, b] of STAT_COLLECTIONS) {
      cases.push({ label: `corr(${la}, ${lb})`, run: (L) => call(L, 'corr', [a(L), b(L)]) });
    }
    cases.push({ label: `corr(${la})`, run: (L) => call(L, 'corr', [a(L)]) });
    cases.push({ label: `corr(${la}, 1)`, run: (L) => call(L, 'corr', [a(L), 1]) });
    cases.push({ label: `corr('2', ${la})`, run: (L) => call(L, 'corr', ['2', a(L)]) });
  }
  cases.push({ label: 'corr()', run: (L) => call(L, 'corr', []) });
  cases.push({
    label: 'corr([1, 2, 3, 4.5], [2, 4, 7, 8])',
    run: (L) =>
      call(L, 'corr', [
        [1, 2, 3, 4.5],
        [2, 4, 7, 8],
      ]),
  });
  cases.push({
    label: 'corr(dense, dense)',
    run: (L) => call(L, 'corr', [L.matrix([1, 2, 3, 4.5]), L.matrix([2, 4, 7, 8])]),
  });
  cases.push({
    label: 'corr(rows, rows)',
    run: (L) =>
      call(L, 'corr', [
        [
          [1, 2.2, 3, 4.8, 5],
          [1, 2, 3, 4, 5],
        ],
        [
          [4, 5.3, 6.6, 7, 8],
          [1, 2, 3, 4, 5],
        ],
      ]),
  });
  return cases;
}

export const SWEEP_CONFIGS: [string, Record<string, unknown>][] = [
  ['default', {}],
  ['relTol 1e-2', { relTol: 1e-2, absTol: 1e-5 }],
  ['number: BigNumber', { number: 'BigNumber' }],
  ['number: Fraction', { number: 'Fraction' }],
  ['number: bigint', { number: 'bigint' }],
  ['matrix: Array', { matrix: 'Array' }],
];
