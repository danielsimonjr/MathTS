import { invokeRuntime } from '../helpers/runtime-call.js';
import { describe, it, expect, afterEach } from 'vitest';
import { create as createOracle, all as oracleAll } from 'mathjs';
import * as native from '../../src/index.js';
import { DEFAULT_CONFIG } from '@danielsimonjr/mathts-core/internal';

/**
 * #1844: every relational function reads `relTol` / `absTol` from the active config on
 * every call: the process-wide `config()` and a `runWithConfig` overlay.
 *
 * Before the fix the typed fast paths held the tolerance out of reach of the config:
 * `larger`, `largerEq`, `smaller`, `smallerEq` and `compare` compared numbers and
 * BigNumbers exactly, `equal` read the process-wide config but not an overlay,
 * `equal` of two BigNumbers and of two Complex was exact, and `equalScalar`,
 * `unequal` and `deepEqual` used the constants 1e-12 / 1e-15.
 *
 * The expected value of every case is the answer of the real mathjs 15.3.0 package on
 * an instance with the same tolerance. Nothing here is pinned by hand.
 */

type Lib = {
  bignumber(v: unknown): unknown;
  fraction(n: unknown, d?: unknown): unknown;
  complex(re: number, im: number): unknown;
  matrix(d: unknown): unknown;
  sparse(d: unknown): unknown;
  [name: string]: unknown;
};

const NATIVE = native;

const TOLERANT = [
  'equal',
  'unequal',
  'larger',
  'largerEq',
  'smaller',
  'smallerEq',
  'compare',
] as const;

/** A wide and a narrow tolerance; the default (1e-12 / 1e-15) lies between them. */
const WIDE = { relTol: 1e-6, absTol: 1e-9 };
const NARROW = { relTol: 1e-14, absTol: 1e-17 };

type Pair = [string, (L: Lib) => [unknown, unknown]];

const SCALAR_PAIRS: Pair[] = [
  ['number 1+1e-9, 1', () => [1 + 1e-9, 1]],
  ['number 1, 1+1e-9', () => [1, 1 + 1e-9]],
  ['number 1+1e-13, 1', () => [1 + 1e-13, 1]],
  ['number 1, 1+1e-13', () => [1, 1 + 1e-13]],
  ['number 1+1e-4, 1', () => [1 + 1e-4, 1]],
  ['number 1, 1+1e-4', () => [1, 1 + 1e-4]],
  ['number 1e-10, 0', () => [1e-10, 0]],
  ['number 0, 1e-10', () => [0, 1e-10]],
  ['number 1e-16, 0', () => [1e-16, 0]],
  ['number 1e-7, 0', () => [1e-7, 0]],
  ['number -1-1e-9, -1', () => [-1 - 1e-9, -1]],
  ['number 1e20+1e12, 1e20', () => [1e20 + 1e12, 1e20]],
  ['number 2, 2', () => [2, 2]],
  ['number 2, 3', () => [2, 3]],
  ['number -0, 0', () => [-0, 0]],
  ['number NaN, 1', () => [NaN, 1]],
  ['number 1, NaN', () => [1, NaN]],
  ['number NaN, NaN', () => [NaN, NaN]],
  ['number Infinity, 1e308', () => [Infinity, 1e308]],
  ['number Infinity, Infinity', () => [Infinity, Infinity]],
  ['number -Infinity, Infinity', () => [-Infinity, Infinity]],
  ['BigNumber 1.000000001, 1', (L) => [L.bignumber('1.000000001'), L.bignumber(1)]],
  ['BigNumber 1, 1.000000001', (L) => [L.bignumber(1), L.bignumber('1.000000001')]],
  ['BigNumber 1.0000000000001, 1', (L) => [L.bignumber('1.0000000000001'), L.bignumber(1)]],
  ['BigNumber 1.0001, 1', (L) => [L.bignumber('1.0001'), L.bignumber(1)]],
  ['BigNumber 1, 1.0001', (L) => [L.bignumber(1), L.bignumber('1.0001')]],
  ['BigNumber 1e-10, 0', (L) => [L.bignumber('1e-10'), L.bignumber(0)]],
  ['BigNumber 0, 1e-10', (L) => [L.bignumber(0), L.bignumber('1e-10')]],
  ['BigNumber 2, 2', (L) => [L.bignumber(2), L.bignumber(2)]],
  ['BigNumber 1e40+1e30, 1e40', (L) => [L.bignumber('1.0000000001e40'), L.bignumber('1e40')]],
  ['BigNumber, number', (L) => [L.bignumber('1.000000001'), 1]],
  ['number, BigNumber', (L) => [1, L.bignumber('1.000000001')]],
  // A Fraction is exact: no tolerance applies, at any config.
  ['Fraction 1000000001/1000000000, 1', (L) => [L.fraction(1000000001, 1000000000), L.fraction(1)]],
  ['Fraction 1, 1000000001/1000000000', (L) => [L.fraction(1), L.fraction(1000000001, 1000000000)]],
  ['Fraction 1/3, 1/3', (L) => [L.fraction(1, 3), L.fraction(1, 3)]],
  ['bigint 3n, 2n', () => [3n, 2n]],
  ['bigint 2n, 2n', () => [2n, 2n]],
];

/** Complex has no order: `equal` and `unequal` are the functions that accept it. */
const COMPLEX_PAIRS: Pair[] = [
  ['Complex re differs by 1e-9', (L) => [L.complex(1 + 1e-9, 2), L.complex(1, 2)]],
  ['Complex im differs by 1e-9', (L) => [L.complex(1, 2), L.complex(1, 2 + 1e-9)]],
  ['Complex im differs by 1e-13', (L) => [L.complex(1, 2), L.complex(1, 2 + 1e-13)]],
  ['Complex differs by 1e-3', (L) => [L.complex(1, 2), L.complex(1, 2.001)]],
  ['Complex equal', (L) => [L.complex(1, 2), L.complex(1, 2)]],
];

const COLLECTION_PAIRS: Pair[] = [
  [
    'Array, Array',
    () => [
      [1 + 1e-9, 2, 3, 1e-10],
      [1, 2 + 1e-9, 3.1, 0],
    ],
  ],
  ['Array, number', () => [[1 + 1e-9, 1 - 1e-9, 2, 1 + 1e-13], 1]],
  ['number, Array', () => [1, [1 + 1e-9, 1 - 1e-9, 2, 1 + 1e-13]]],
  ['nested Array', () => [[[1 + 1e-9, 2]], [[1, 2 - 1e-9]]]],
  ['dense, dense', (L) => [L.matrix([1 + 1e-9, 2, 5]), L.matrix([1, 2 - 1e-9, 4])]],
  ['dense, number', (L) => [L.matrix([1 + 1e-9, 2, 1 - 1e-13]), 1]],
  ['number, dense', (L) => [1, L.matrix([1 + 1e-9, 2, 1 - 1e-13])]],
  ['dense, Array', (L) => [L.matrix([1 + 1e-9, 2]), [1, 2]]],
  [
    'dense 2-D, dense 2-D',
    (L) => [
      L.matrix([
        [1 + 1e-9, 0],
        [1e-10, 2],
      ]),
      L.matrix([
        [1, 0],
        [0, 2 + 1e-9],
      ]),
    ],
  ],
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
  [
    'BigNumber Array',
    (L) => [
      [L.bignumber('1.000000001'), L.bignumber(2)],
      [L.bignumber(1), L.bignumber(2)],
    ],
  ],
  ['BigNumber dense', (L) => [L.matrix([L.bignumber('1.000000001')]), L.matrix([L.bignumber(1)])]],
  ['Fraction Array', (L) => [[L.fraction(1000000001, 1000000000)], [L.fraction(1)]]],
];

/**
 * A result as plain data. `compare` gives a number in this package and the type of its
 * operands in mathjs (a BigNumber for two BigNumbers), so a numeric result is compared
 * by its number value; a matrix by its nested Array.
 */
function plain(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(plain);
  if (typeof value === 'object' && value !== null) {
    const v = value as { toArray?: () => unknown; toNumber?: () => number; valueOf(): unknown };
    if (typeof v.toArray === 'function') return plain(v.toArray());
    if (typeof v.toNumber === 'function') return v.toNumber();
    return Number(v.valueOf());
  }
  if (typeof value === 'bigint') return Number(value);
  return value;
}

type Outcome = { value: unknown } | { throws: true };

function outcome(run: () => unknown): Outcome {
  try {
    return { value: plain(run()) };
  } catch {
    return { throws: true };
  }
}

function callOn(L: Lib, name: string, pair: Pair[1]): unknown {
  const [a, b] = pair(L);
  return (L[name] as (x: unknown, y: unknown) => unknown)(a, b);
}

const oracleWith = (config: Record<string, unknown>): Lib =>
  invokeRuntime(createOracle, oracleAll, config) as Lib;

const ORACLE_DEFAULT = oracleWith({});
const ORACLE_WIDE = oracleWith(WIDE);
const ORACLE_NARROW = oracleWith(NARROW);

const pairsOf = (name: string): Pair[] =>
  name === 'equal' || name === 'unequal'
    ? [...SCALAR_PAIRS, ...COMPLEX_PAIRS, ...COLLECTION_PAIRS]
    : [...SCALAR_PAIRS, ...COLLECTION_PAIRS];

describe('#1844 relational functions read the tolerance of the active config', () => {
  // The config is a process-wide singleton: every test puts it back.
  const snapshot = { ...DEFAULT_CONFIG };
  afterEach(() => {
    for (const key of Object.keys(DEFAULT_CONFIG)) {
      if (!(key in snapshot)) Reflect.deleteProperty(DEFAULT_CONFIG, key);
    }
    Object.assign(DEFAULT_CONFIG, snapshot);
  });

  for (const name of TOLERANT) {
    describe(name, () => {
      const pairs = pairsOf(name);

      it('the default tolerance', () => {
        for (const [label, pair] of pairs) {
          expect(
            outcome(() => callOn(NATIVE, name, pair)),
            label
          ).toEqual(outcome(() => callOn(ORACLE_DEFAULT, name, pair)));
        }
      });

      it('a wider tolerance set by config()', () => {
        native.config(WIDE);
        for (const [label, pair] of pairs) {
          expect(
            outcome(() => callOn(NATIVE, name, pair)),
            label
          ).toEqual(outcome(() => callOn(ORACLE_WIDE, name, pair)));
        }
      });

      it('a narrower tolerance set by config()', () => {
        native.config(NARROW);
        for (const [label, pair] of pairs) {
          expect(
            outcome(() => callOn(NATIVE, name, pair)),
            label
          ).toEqual(outcome(() => callOn(ORACLE_NARROW, name, pair)));
        }
      });

      it('a wider tolerance set by a runWithConfig overlay', () => {
        for (const [label, pair] of pairs) {
          expect(
            outcome(() => native.runWithConfig(WIDE, () => callOn(NATIVE, name, pair))),
            label
          ).toEqual(outcome(() => callOn(ORACLE_WIDE, name, pair)));
          // The overlay ends with its call: the next call is at the default again.
          expect(
            outcome(() => callOn(NATIVE, name, pair)),
            label + ' (after)'
          ).toEqual(outcome(() => callOn(ORACLE_DEFAULT, name, pair)));
        }
      });

      it('an overlay wins over the process-wide tolerance', () => {
        native.config(WIDE);
        for (const [label, pair] of pairs) {
          expect(
            outcome(() => native.runWithConfig(NARROW, () => callOn(NATIVE, name, pair))),
            label
          ).toEqual(outcome(() => callOn(ORACLE_NARROW, name, pair)));
          expect(
            outcome(() => callOn(NATIVE, name, pair)),
            label + ' (after)'
          ).toEqual(outcome(() => callOn(ORACLE_WIDE, name, pair)));
        }
      });

      it('the cases distinguish the tolerances (the sweep is not vacuous)', () => {
        const differs = (A: Lib, B: Lib, kind: string): number =>
          pairs.filter(
            ([label, pair]) =>
              label.startsWith(kind) &&
              JSON.stringify(outcome(() => callOn(A, name, pair))) !==
                JSON.stringify(outcome(() => callOn(B, name, pair)))
          ).length;
        for (const kind of ['number', 'BigNumber', 'dense', 'sparse', 'Array']) {
          expect(differs(ORACLE_DEFAULT, ORACLE_WIDE, kind), kind + ' wide').toBeGreaterThan(0);
        }
        expect(differs(ORACLE_DEFAULT, ORACLE_NARROW, 'number'), 'narrow').toBeGreaterThan(0);
      });
    });
  }

  it('config({ epsilon }) applies to every function (the report of #1844)', () => {
    const warn = console.warn;
    console.warn = () => {};
    try {
      native.config({ epsilon: 1e-6 });
    } finally {
      console.warn = warn;
    }
    expect(native.equal(1, 1 + 1e-9)).toBe(true);
    expect(native.unequal(1, 1 + 1e-9)).toBe(false);
    expect(native.larger(1 + 1e-9, 1)).toBe(false);
    expect(native.largerEq(1, 1 + 1e-9)).toBe(true);
    expect(native.smaller(1, 1 + 1e-9)).toBe(false);
    expect(native.smallerEq(1 + 1e-9, 1)).toBe(true);
    expect(native.compare(1 + 1e-9, 1)).toBe(0);
  });

  it('equal of two numbers sees a runWithConfig overlay (the report of #1844)', () => {
    expect(native.equal(1, 1 + 1e-9)).toBe(false);
    expect(native.runWithConfig(WIDE, () => native.equal(1, 1 + 1e-9))).toBe(true);
    expect(native.equal(1, 1 + 1e-9)).toBe(false);
  });

  it('a Fraction and a bigint stay exact at any tolerance', () => {
    const huge = { relTol: 0.5, absTol: 0.5 };
    native.config(huge);
    const a = native.fraction(1000000001, 1000000000);
    const b = native.fraction(1);
    expect(native.equal(a, b)).toBe(false);
    expect(native.larger(a, b)).toBe(true);
    expect(native.compare(a, b)).toBe(1);
    expect(native.equal(3n, 2n)).toBe(false);
    expect(native.larger(3n, 2n)).toBe(true);
    expect(native.compare(3n, 2n)).toBe(1);
  });

  describe('equalScalar and deepEqual', () => {
    const scalarOnly = SCALAR_PAIRS.filter(
      ([label]) => label.startsWith('number') || label.startsWith('BigNumber ')
    );

    for (const [path, apply, oracle] of [
      ['default', (run: () => unknown) => run(), ORACLE_DEFAULT],
      [
        'runWithConfig overlay',
        (run: () => unknown) => native.runWithConfig(WIDE, run),
        ORACLE_WIDE,
      ],
    ] as [string, (run: () => unknown) => unknown, Lib][]) {
      it(`${path}: equalScalar and deepEqual`, () => {
        for (const [label, pair] of scalarOnly) {
          if (label === 'BigNumber, number' || label === 'number, BigNumber') continue;
          for (const name of ['equalScalar', 'deepEqual']) {
            expect(
              outcome(() => apply(() => callOn(NATIVE, name, pair))),
              `${name} ${label}`
            ).toEqual(outcome(() => callOn(oracle, name, pair)));
          }
        }
        for (const [label, pair] of COLLECTION_PAIRS.filter(([l]) => l.includes('Array'))) {
          if (label === 'Array, number' || label === 'number, Array') continue;
          expect(
            outcome(() => apply(() => callOn(NATIVE, 'deepEqual', pair))),
            label
          ).toEqual(outcome(() => callOn(oracle, 'deepEqual', pair)));
        }
      });
    }

    it('a wider tolerance set by config()', () => {
      native.config(WIDE);
      expect(native.equalScalar(1, 1 + 1e-9)).toBe(true);
      expect(native.unequal(1, 1 + 1e-9)).toBe(false);
      expect(native.deepEqual([1, [2]], [1 + 1e-9, [2 - 1e-9]])).toBe(true);
      // compareNatural is an exact order by design: it does not read the tolerance
      expect(native.compareNatural(1 + 1e-9, 1)).toBe(1);
      expect(native.compareNatural(native.bignumber('1.000000001'), native.bignumber(1))).toBe(1);
    });
  });
});
