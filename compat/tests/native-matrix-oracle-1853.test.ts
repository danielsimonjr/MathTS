/**
 * #1853: a matrix of the public MathTS matrix package (a native `DenseMatrix` or
 * `SparseMatrix`) passed to one of the 45 arithmetic and bitwise functions becomes the
 * compat matrix of the same data and storage, and the call then takes the mathjs 15.3.0
 * signature. The oracle is mathjs itself, given the mathjs matrix of the same data and
 * storage: the result must have the same value, the same type (`typeOf`), storage, size
 * and datatype, and an error the same constructor, name and message. No expected value is
 * typed by hand.
 */
import { describe, expect, it } from 'vitest';
import * as mathjsNamed from 'mathjs';
import {
  DenseMatrix as NativeDenseMatrix,
  SparseMatrix as NativeSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import * as compatNamed from '../src/index.js';
import { MATHJS_DISPATCH_NAMES } from '../src/mathjs-dispatch-bundle.js';

/** A value or function of either library, read through the same loose surface. */
interface Lib {
  [name: string]: (...args: unknown[]) => unknown;
}
// The one cast of this file: both libraries are read through the same loose surface.
const asLib = (value: unknown): Lib => value as Lib;

type Storage = 'dense' | 'sparse';

/**
 * An operand: on the compat side the native matrix (or the plain value), on the mathjs
 * side the mathjs value of the same data.
 */
interface Operand {
  label: string;
  native: boolean;
  compat: (L: Lib) => unknown;
  mathjs: (L: Lib) => unknown;
}

function nativeOperand(storage: Storage, rows: number, cols: number, data?: number[][]): Operand {
  const label = `native ${storage} ${data ? JSON.stringify(data) : `${rows}x${cols} zeros`}`;
  const dense = (): NativeDenseMatrix =>
    data ? NativeDenseMatrix.fromArray(data) : NativeDenseMatrix.zeros(rows, cols);
  return {
    label,
    native: true,
    compat: () => (storage === 'dense' ? dense() : NativeSparseMatrix.fromDense(dense())),
    mathjs: (L) => (data ? L.matrix(data, storage) : L.zeros([rows, cols], storage)),
  };
}

function plainOperand(label: string, make: (L: Lib) => unknown): Operand {
  return { label, native: false, compat: make, mathjs: make };
}

const NATIVE: Operand[] = [
  nativeOperand('dense', 2, 2, [
    [4, 2],
    [3, 9],
  ]),
  nativeOperand('dense', 2, 2, [
    [-1.5, 0.25],
    [2, -8],
  ]),
  nativeOperand('dense', 1, 3, [[6, 10, 15]]),
  nativeOperand('dense', 0, 3),
  nativeOperand('sparse', 2, 2, [
    [4, 0],
    [0, 9],
  ]),
  nativeOperand('sparse', 2, 2, [
    [0, -3],
    [5, 0],
  ]),
  nativeOperand('sparse', 0, 3),
];

const OTHERS: Operand[] = [
  plainOperand('compat dense [[1,2],[3,4]]', (L) =>
    L.matrix([
      [1, 2],
      [3, 4],
    ])
  ),
  plainOperand('compat sparse [[1,0],[0,2]]', (L) =>
    L.sparse([
      [1, 0],
      [0, 2],
    ])
  ),
  plainOperand('Array [[1,2],[3,4]]', () => [
    [1, 2],
    [3, 4],
  ]),
  plainOperand('Array [1,2]', () => [1, 2]),
  plainOperand('2', () => 2),
  plainOperand('-3', () => -3),
  plainOperand('0.5', () => 0.5),
  plainOperand('true', () => true),
  plainOperand('bignumber(2)', (L) => L.bignumber(2)),
  plainOperand('fraction(1, 2)', (L) => L.fraction(1, 2)),
  plainOperand('complex(1, 2)', (L) => L.complex(1, 2)),
  plainOperand("'fro'", () => 'fro'),
];

interface Case {
  label: string;
  run: (L: Lib, side: 'compat' | 'mathjs', fn: (...args: unknown[]) => unknown) => unknown;
}

function cases(name: string): Case[] {
  const make = (operands: Operand[]): Case => ({
    label: `${name}(${operands.map((o) => o.label).join(', ')})`,
    run: (L, side, fn) => fn(...operands.map((o) => o[side](L))),
  });
  const all = [...NATIVE, ...OTHERS];
  const list: Case[] = NATIVE.map((a) => make([a]));
  for (const a of all) {
    for (const b of all) {
      if (a.native || b.native) list.push(make([a, b]));
    }
  }
  // Three operands: the variadic functions fold, the others throw an arguments error.
  list.push(make([NATIVE[0] as Operand, NATIVE[4] as Operand, OTHERS[4] as Operand]));
  return list;
}

function render(L: Lib, value: unknown): string {
  const type = String(L.typeOf(value));
  if (value !== null && typeof value === 'object' && (value as { isMatrix?: boolean }).isMatrix) {
    const m = value as {
      storage(): string;
      size(): number[];
      datatype(): unknown;
      toArray(): unknown;
    };
    return `${type} storage=${m.storage()} size=${JSON.stringify(m.size())} datatype=${String(
      m.datatype()
    )} ${json(m.toArray())}`;
  }
  return `${type} ${json(value)}`;
}

function json(value: unknown): string {
  if (typeof value === 'number' && Object.is(value, -0)) return '-0';
  return String(
    JSON.stringify(value, (_key, v: unknown) =>
      typeof v === 'bigint'
        ? `bigint:${String(v)}`
        : typeof v === 'number' && !Number.isFinite(v)
          ? `number:${String(v)}`
          : v
    )
  );
}

function outcome(L: Lib, run: () => unknown): string {
  try {
    return render(L, run());
  } catch (error) {
    if (!(error instanceof Error)) return `threw ${String(error)}`;
    return `throws constructor=${error.constructor.name} name=${error.name}: ${error.message}`;
  }
}

/**
 * The class-shape difference of the #1787 sweep: an `ArgumentsError` or a
 * `DimensionError` has the mathjs name and message, but the MathTS class is its own
 * `constructor`, where the mathjs one has `Error` or `RangeError` (#1773, #1799). The
 * shape of the error classes is not the subject of the dispatch.
 */
function errorClassShape(row: { mathjs: string; compat: string }): string | undefined {
  for (const [base, name] of [
    ['Error', 'ArgumentsError'],
    ['RangeError', 'DimensionError'],
  ] as const) {
    const prefix = `throws constructor=${base} name=${name}:`;
    if (
      row.mathjs.startsWith(prefix) &&
      row.compat === row.mathjs.replace(`constructor=${base} `, `constructor=${name} `)
    ) {
      return name;
    }
  }
  return undefined;
}

/**
 * The calls that differ for a compat matrix of the same data as well, so not because of
 * the native operand; they are listed so that a fix shows here.
 * - `pow` of a matrix that is not square: the mathjs `Error` is a `RangeError` in the
 *   factory of the functions package (`notSquareError`), and for a 0 x 3 matrix mathjs
 *   reads the size of `toArray()` (`[0]`, one dimension) where the factory keeps 0 x 3.
 * - `rightLogShift` of a BigNumber and a 0 x 3 matrix: mathjs keeps the size 0 x 3, the
 *   factory gives size `[0]` (`leftShift` and `rightArithShift` keep it).
 */
const PRE_EXISTING: readonly string[] = [
  ...['2', '-3', 'true', 'bignumber(2)'].flatMap((exponent) => [
    `pow(native dense [[6,10,15]], ${exponent})`,
    `pow(native dense 0x3 zeros, ${exponent})`,
    `pow(native sparse 0x3 zeros, ${exponent})`,
  ]),
  'rightLogShift(bignumber(2), native dense 0x3 zeros)',
  'rightLogShift(bignumber(2), native sparse 0x3 zeros)',
].sort();

interface Comparison {
  /** Calls that differ in the class shape of the error only, as `class: call`. */
  shape: string[];
  /** Every other call that differs. */
  other: string[];
}

function compare(compatLib: Lib, mathjsLib: Lib, compatFns: Lib): Comparison {
  const shape: string[] = [];
  const other: string[] = [];
  for (const name of MATHJS_DISPATCH_NAMES) {
    for (const c of cases(name)) {
      const mathjs = outcome(mathjsLib, () =>
        c.run(mathjsLib, 'mathjs', mathjsLib[name] as (...a: unknown[]) => unknown)
      );
      const compat = outcome(compatLib, () =>
        c.run(compatLib, 'compat', compatFns[name] as (...a: unknown[]) => unknown)
      );
      if (mathjs === compat) continue;
      const kind = errorClassShape({ mathjs, compat });
      if (kind !== undefined) shape.push(`${kind}: ${c.label}`);
      else other.push(c.label);
    }
  }
  return { shape: shape.sort(), other: other.sort() };
}

/** The gcd calls with a two-dimensional, non-empty native matrix and nothing else. */
const GCD_SHAPE = NATIVE.filter(
  (o) => !o.label.includes('[[6,10,15]]') && !o.label.includes('0x3')
).map((o) => `ArgumentsError: gcd(${o.label})`);

/** Every ArgumentsError of the shape difference is one of the gcd calls. */
function expectShape(shape: string[]): void {
  const argumentsErrors = shape.filter((row) => row.startsWith('ArgumentsError: '));
  expect(argumentsErrors).toEqual([...GCD_SHAPE].sort());
  expect(shape.every((row) => /^(ArgumentsError|DimensionError): /.test(row))).toBe(true);
}

describe('#1853 native matrix operands of the 45 arithmetic and bitwise functions', () => {
  it('the case list covers 45 functions', () => {
    expect(MATHJS_DISPATCH_NAMES).toHaveLength(45);
    const n = NATIVE.length;
    const all = n + OTHERS.length;
    // One-operand calls, the pairs with a native operand, and one three-operand call.
    expect(cases('add')).toHaveLength(n + all * all - OTHERS.length ** 2 + 1);
  });

  it('create(all): every call matches mathjs 15.3.0', () => {
    const compat = asLib(compatNamed.create(compatNamed.all));
    const mathjs = asLib(mathjsNamed.create(mathjsNamed.all));
    const { shape, other } = compare(compat, mathjs, compat);
    expect(other).toEqual(PRE_EXISTING);
    expectShape(shape);
  }, 240_000);

  it('the named exports: every call matches the named exports of mathjs 15.3.0', () => {
    const instance = asLib(compatNamed.default);
    const { shape, other } = compare(instance, asLib(mathjsNamed), asLib(compatNamed));
    expect(other).toEqual(PRE_EXISTING);
    expectShape(shape);
  }, 240_000);

  it('a native matrix operand gives a compat matrix result, not a native one', () => {
    const compat = asLib(compatNamed.create(compatNamed.all));
    const native = NativeDenseMatrix.fromArray([
      [1, 2],
      [3, 4],
    ]);
    const sum = compat.add(native, native);
    expect(sum instanceof NativeDenseMatrix).toBe(false);
    expect(compat.isMatrix(sum)).toBe(true);
    expect(sum instanceof (compat.DenseMatrix as unknown as abstract new () => object)).toBe(true);
  });
});

describe('#1853 the named mad and the shims namespace are the functions of mathjs', () => {
  const shims = asLib(compatNamed.shims);
  const named = asLib(compatNamed);
  const oracle = asLib(mathjsNamed);
  const run = (fn: (...args: unknown[]) => unknown, args: unknown[]): string => {
    try {
      return json(fn(...args));
    } catch (error) {
      return `throws ${(error as Error).constructor.name}: ${(error as Error).message}`;
    }
  };

  it('mad', () => {
    for (const args of [
      [1, 2, 3, 4],
      [[1, 2, 3, 4]],
      [
        [
          [1, 2],
          [3, 5],
        ],
      ],
      [2n, 0],
      ['2', 0],
      [],
    ]) {
      expect(run(named.mad as (...a: unknown[]) => unknown, args)).toBe(
        run(oracle.mad as (...a: unknown[]) => unknown, args)
      );
    }
  });

  it('the arithmetic members of shims', () => {
    const calls: [string, unknown[]][] = [
      ['add', [1, 2, 3]],
      ['add', [[1, 2], 3]],
      [
        'subtract',
        [
          [1, 2],
          [3, 4],
        ],
      ],
      [
        'multiply',
        [
          [
            [1, 2],
            [3, 4],
          ],
          [5, 6],
        ],
      ],
      ['divide', [1, 0]],
      ['pow', [-8, 1 / 3]],
      ['sqrt', [-4]],
      ['abs', [[-1, 2]]],
      ['exp', [1]],
      ['log', [8, 2]],
      ['fix', [-2.5]],
      ['gcd', [12, 18, 8]],
      ['lcm', [4, 6]],
      ['invmod', [3, 11]],
      ['round', [2.345, 2]],
      ['floor', [-1.5]],
      ['ceil', [1.2]],
      [
        'dotMultiply',
        [
          [1, 2],
          [3, 4],
        ],
      ],
    ];
    for (const [name, args] of calls) {
      expect(`${name}: ${run(shims[name] as (...a: unknown[]) => unknown, args)}`).toBe(
        `${name}: ${run(oracle[name] as (...a: unknown[]) => unknown, args)}`
      );
      expect(shims[name]).toBe(named[name]);
    }
  });
});
