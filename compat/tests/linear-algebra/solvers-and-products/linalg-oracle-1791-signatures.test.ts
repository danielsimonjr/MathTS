/**
 * #1791 — the signatures and scalar types of the compat linear algebra against the real mathjs
 * 15.3.0: the implicit conversions of the mathjs typed-function (bigint, boolean, string,
 * Fraction, BigNumber, Complex), the scalar functions that the matrix functions call (Units,
 * Complex infinities, bigint entries), the right-hand sides of the solvers, the vector forms of
 * `dot` and `kron`, the arguments of `slu`, and `pow` and `divide` of scalars and sparse
 * matrices. The rendering and the comparison are in `helpers/linalg-oracle-1791.ts`; no
 * expected value is typed by hand.
 */
import { runtimeFunction } from '../../helpers/runtime-surface.js';
import { describe, expect, it } from 'vitest';
import { expectParity, sweep, type Case, type Lib } from '../../helpers/linalg-oracle-1791.js';

const BIG = 2n ** 60n;

/** One value of each scalar type that the typed-function conversions start from. */
const SCALARS: [string, (m: Lib) => unknown][] = [
  ['number', () => 1.5],
  ['integer', () => 2],
  ['long number', () => 1.2345678901234567],
  ['bigint', () => 3n],
  ['huge bigint', () => BIG],
  ['negative huge bigint', () => -BIG],
  ['true', () => true],
  ['false', () => false],
  ['numeric string', () => '2'],
  ['decimal string', () => '1.5'],
  ['complex string', () => '2+3i'],
  ['fraction string', () => '1/3'],
  ['bad string', () => 'zz'],
  ['BigNumber', (m) => m.bignumber(2)],
  ['Fraction', (m) => m.fraction(1, 3)],
  ['Complex', (m) => m.complex(1, 1)],
  ['null', () => null],
];

/** Every pair of scalar types, through the linear-algebra `multiply`, `divide` and `pow`. */
function conversionCases(): Case[] {
  const cases: Case[] = [];
  for (const [la, a] of SCALARS) {
    for (const [lb, b] of SCALARS) {
      for (const fn of ['multiply', 'divide', 'pow']) {
        cases.push({ fn, label: `${la}, ${lb}`, args: (m) => [a(m), b(m)] });
      }
    }
    cases.push({ fn: 'multiply', label: `${la} * [1, 2]`, args: (m) => [a(m), [1, 2]] });
    cases.push({
      fn: 'multiply',
      label: `${la} * matrix`,
      args: (m) => [a(m), m.matrix([1, 2])],
    });
    cases.push({ fn: 'det', label: `[[${la}]]`, args: (m) => [[[a(m)]]] });
  }
  return cases;
}

/** Scalars at the edges of the complex.js and power rules. */
function edgeScalarCases(): Case[] {
  const cases: Case[] = [];
  const c = (re: number, im: number) => (m: Lib) => m.complex(re, im);
  const values: [string, (m: Lib) => unknown][] = [
    ['inf', c(Infinity, 0)],
    ['inf i', c(0, Infinity)],
    ['nan', c(NaN, 0)],
    ['zero', c(0, 0)],
    ['one', c(1, 0)],
    ['i', c(0, 1)],
  ];
  for (const [la, a] of values) {
    for (const [lb, b] of values) {
      cases.push({ fn: 'multiply', label: `${la} * ${lb}`, args: (m) => [a(m), b(m)] });
      cases.push({ fn: 'divide', label: `${la} / ${lb}`, args: (m) => [a(m), b(m)] });
      // A row times a column sums two products: complex.js `add` of the scope.
      cases.push({
        fn: 'multiply',
        label: `[${la}, ${lb}] * [${lb}; ${la}]`,
        args: (m) => [[[a(m), b(m)]], [[b(m)], [a(m)]]],
      });
      // `lsolve` subtracts: complex.js `sub` of the scope.
      cases.push({
        fn: 'lsolve',
        label: `[[1, 0], [${la}, 1]] \\ [${lb}, ${la}]`,
        args: (m) => [
          [
            [1, 0],
            [a(m), 1],
          ],
          [b(m), a(m)],
        ],
      });
    }
  }
  for (const x of [0.5, -0.5, 2, -2, 1, -1, 0]) {
    for (const y of [Infinity, -Infinity, 0.5, -0.5, 2, 1 / 3]) {
      cases.push({ fn: 'pow', label: `${x} ^ ${y}`, args: () => [x, y] });
      cases.push({
        fn: 'pow',
        label: `big ${x} ^ big ${y}`,
        args: (m) => [m.bignumber(x), m.bignumber(y)],
      });
      cases.push({
        fn: 'pow',
        label: `big ${x} ^ ${y}`,
        args: (m) => [m.bignumber(x), y],
      });
    }
  }
  cases.push({ fn: 'pow', label: 'predictable', args: (m) => [m.bignumber(-2), m.bignumber(0.5)] });
  return cases;
}

/** Matrices of Units, bigints, booleans and strings through the matrix functions. */
function entryTypeCases(): Case[] {
  const cases: Case[] = [];
  const matrices: [string, (m: Lib) => unknown[][]][] = [
    [
      'bigint',
      () => [
        [4n, 1n],
        [2n, 3n],
      ],
    ],
    [
      'boolean',
      () => [
        [true, false],
        [true, true],
      ],
    ],
    [
      'string',
      () => [
        ['4', '1'],
        ['2', '3'],
      ],
    ],
    [
      'unit',
      (m) => [
        [m.unit('4 m'), m.unit('1 m')],
        [m.unit('2 m'), m.unit('3 m')],
      ],
    ],
    [
      'mixed units',
      (m) => [
        [m.unit('4 m'), m.unit('1 s')],
        [m.unit('2 m'), m.unit('3 s')],
      ],
    ],
    [
      'valueless units',
      (m) => [
        [m.unit('m'), m.unit('m')],
        [m.unit('m'), m.unit('m')],
      ],
    ],
    [
      'unit with offset',
      (m) => [
        [m.unit('4 degC'), m.unit('1 degC')],
        [m.unit('2 degC'), m.unit('3 degC')],
      ],
    ],
  ];
  for (const [label, a] of matrices) {
    for (const fn of ['det', 'inv', 'lup', 'qr', 'transpose', 'ctranspose', 'trace']) {
      cases.push({ fn, label, args: (m) => [a(m)] });
    }
    cases.push({ fn: 'multiply', label: `${label} * self`, args: (m) => [a(m), a(m)] });
    cases.push({ fn: 'multiply', label: `${label} * [1; 2]`, args: (m) => [a(m), [[1], [2]]] });
    cases.push({ fn: 'multiply', label: `${label} * 2`, args: (m) => [a(m), 2] });
    cases.push({ fn: 'multiply', label: `[1, 2] * ${label}`, args: (m) => [[1, 2], a(m)] });
    cases.push({ fn: 'divide', label: `${label} / 2`, args: (m) => [a(m), 2] });
    cases.push({ fn: 'lsolve', label, args: (m) => [a(m), [1, 2]] });
    cases.push({ fn: 'usolve', label, args: (m) => [a(m), [1, 2]] });
    cases.push({ fn: 'lusolve', label, args: (m) => [a(m), [1, 2]] });
    cases.push({ fn: 'dot', label, args: (m) => [a(m)[0], a(m)[1]] });
    cases.push({ fn: 'kron', label, args: (m) => [a(m), a(m)] });
    cases.push({ fn: 'pow', label: `${label} ^ 2`, args: (m) => [a(m), 2] });
    cases.push({ fn: 'norm', label: `${label} fro`, args: (m) => [a(m), 'fro'] });
  }
  return cases;
}

const A = [
  [2, 0, 0],
  [1, 3, 0],
  [4, 5, 6],
];
const U = [
  [2, 1, 4],
  [0, 3, 5],
  [0, 0, 6],
];

/** Every form of a right-hand side, the solver forms and the dimension errors. */
function solverCases(): Case[] {
  const cases: Case[] = [];
  const rhs: [string, (m: Lib) => unknown][] = [
    ['array', () => [1, 2, 3]],
    ['column array', () => [[1], [2], [3]]],
    ['vector', (m) => m.matrix([1, 2, 3])],
    ['column', (m) => m.matrix([[1], [2], [3]])],
    ['sparse column', (m) => m.sparse([[1], [0], [3]])],
    ['typed column', (m) => m.matrix([[1], [2], [3]], 'dense', 'number')],
    ['short array', () => [1, 2]],
    ['short column array', () => [[1], [2]]],
    [
      'wide array',
      () => [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
    ],
    ['short vector', (m) => m.matrix([1, 2])],
    ['short column', (m) => m.matrix([[1], [2]])],
    [
      'wide matrix',
      (m) =>
        m.matrix([
          [1, 2],
          [3, 4],
          [5, 6],
        ]),
    ],
    ['3-D array', () => [[[1]], [[2]], [[3]]]],
    ['3-D matrix', (m) => m.matrix([[[1]], [[2]], [[3]]])],
  ];
  const lhs: [string, (m: Lib) => unknown][] = [
    ['lower array', () => A],
    ['lower dense', (m) => m.matrix(A)],
    ['lower sparse', (m) => m.sparse(A)],
    ['upper array', () => U],
    ['upper dense', (m) => m.matrix(U)],
    ['upper sparse', (m) => m.sparse(U)],
  ];
  for (const [ll, l] of lhs) {
    for (const [lr, r] of rhs) {
      for (const fn of ['lsolve', 'usolve', 'lsolveAll', 'usolveAll', 'lusolve']) {
        cases.push({ fn, label: `${ll} \\ ${lr}`, args: (m) => [l(m), r(m)] });
      }
    }
  }
  // The decomposition forms of lusolve.
  for (const [lr, r] of rhs.slice(0, 6)) {
    cases.push({
      fn: 'lusolve',
      label: `lup object \\ ${lr}`,
      args: (m) => [m.lup(A), r(m)],
    });
    cases.push({
      fn: 'lusolve',
      label: `slu object \\ ${lr}`,
      args: (m) => [m.slu(m.sparse(A), 1, 0.001), r(m)],
    });
    for (const order of [0, 1, 2, 3]) {
      cases.push({
        fn: 'lusolve',
        label: `sparse order ${order} \\ ${lr}`,
        args: (m) => [m.sparse(A), r(m), order, 1],
      });
    }
  }
  cases.push({
    fn: 'lusolve',
    label: 'an object of strings',
    args: () => [{ L: 'a', U: 'b', p: null, q: null }, [1, 2, 3]],
  });
  // Singular systems: lsolveAll and usolveAll keep or drop the candidate solutions.
  const singular: number[][][] = [
    [
      [0, 0],
      [1, 1],
    ],
    [
      [1, 1],
      [0, 0],
    ],
    [
      [0, 0],
      [0, 0],
    ],
    [
      [1, 0],
      [1, 0],
    ],
    [
      [0, 1],
      [0, 1],
    ],
  ];
  for (const s of singular) {
    for (const b of [
      [0, 0],
      [1, 1],
      [0, 1],
      [1, 0],
    ]) {
      for (const fn of ['lsolveAll', 'usolveAll', 'lsolve', 'usolve']) {
        for (const form of ['arr', 'dense', 'sparse'] as const) {
          cases.push({
            fn,
            label: `${form} ${JSON.stringify(s)} \\ ${JSON.stringify(b)}`,
            args: (m) => [form === 'arr' ? s : form === 'dense' ? m.matrix(s) : m.sparse(s), b],
          });
        }
      }
    }
  }
  return cases;
}

/** `dot`, `kron` and `slu` argument forms. */
function productCases(): Case[] {
  const cases: Case[] = [];
  const vectors: [string, (m: Lib) => unknown][] = [
    ['array', () => [1, 2, 3]],
    ['column array', () => [[1], [2], [3]]],
    ['vector', (m) => m.matrix([1, 2, 3])],
    ['column', (m) => m.matrix([[1], [2], [3]])],
    ['complex column', (m) => [[m.complex(1, 1)], [2], [m.complex(0, -1)]]],
    ['sparse column', (m) => m.sparse([[1], [0], [3]])],
    [
      'matrix',
      (m) =>
        m.matrix([
          [1, 2],
          [3, 4],
          [5, 6],
        ]),
    ],
    ['row', () => [[1, 2, 3]]],
    ['short', () => [1, 2]],
    ['short column', () => [[1], [2]]],
  ];
  for (const [la, a] of vectors) {
    for (const [lb, b] of vectors) {
      cases.push({ fn: 'dot', label: `${la} . ${lb}`, args: (m) => [a(m), b(m)] });
      cases.push({ fn: 'kron', label: `${la} x ${lb}`, args: (m) => [a(m), b(m)] });
    }
  }
  const sparse = (m: Lib): unknown => m.sparse(A);
  for (const order of [-1, 0, 1, 2, 3, 4, 1.5, true]) {
    for (const threshold of [-0.1, 0, 0.5, 1, 2]) {
      cases.push({
        fn: 'slu',
        label: `order ${String(order)}, threshold ${threshold}`,
        args: (m) => [sparse(m), order, threshold],
      });
    }
  }
  cases.push({
    fn: 'slu',
    label: 'singular',
    args: (m) => [
      m.sparse([
        [1, 1],
        [1, 1],
      ]),
      0,
      1,
    ],
  });
  return cases;
}

/** `divide` and `pow` of sparse and typed matrices. */
function divideCases(): Case[] {
  const cases: Case[] = [];
  const pattern = (m: Lib): unknown =>
    new (runtimeFunction<new (data: object) => unknown>(m.SparseMatrix))({
      index: [0, 1],
      ptr: [0, 1, 2],
      size: [2, 2],
    });
  cases.push({ fn: 'divide', label: 'pattern / 2', args: (m) => [pattern(m), 2] });
  // A typed SparseMatrix with a scalar of its own type: the element-wise algorithm resolves
  // the scalar function on the zero of the matrix and the scalar. (A scalar of another type
  // meets the conversion of `sparse(data, datatype)`, where the compat package differs from
  // mathjs; that belongs to the matrix constructors, not to the linear algebra.)
  const typedSparse: [string, (m: Lib) => unknown, (m: Lib) => unknown][] = [
    [
      'number',
      (m) =>
        m.sparse(
          [
            [1, 0],
            [0, 4],
          ],
          'number'
        ),
      () => 2,
    ],
    [
      'BigNumber',
      (m) =>
        m.sparse(
          [
            [m.bignumber(1), 0],
            [0, m.bignumber(4)],
          ],
          'BigNumber'
        ),
      (m) => m.bignumber(2),
    ],
    [
      'Fraction',
      (m) =>
        m.sparse(
          [
            [m.fraction(1), 0],
            [0, m.fraction(4)],
          ],
          'Fraction'
        ),
      (m) => m.fraction(2),
    ],
  ];
  for (const [label, s, x] of typedSparse) {
    cases.push({ fn: 'divide', label: `${label} sparse / x`, args: (m) => [s(m), x(m)] });
    cases.push({ fn: 'divide', label: `${label} sparse / self`, args: (m) => [s(m), s(m)] });
    cases.push({ fn: 'pow', label: `${label} sparse ^ 2`, args: (m) => [s(m), 2] });
    cases.push({ fn: 'multiply', label: `${label} sparse * x`, args: (m) => [s(m), x(m)] });
    cases.push({ fn: 'multiply', label: `x * ${label} sparse`, args: (m) => [x(m), s(m)] });
  }
  cases.push({
    fn: 'divide',
    label: 'number sparse / BigNumber',
    args: (m) => [
      m.sparse(
        [
          [1, 0],
          [0, 4],
        ],
        'number'
      ),
      m.bignumber(2),
    ],
  });
  return cases;
}

describe('the signatures and scalar types of the linear algebra equal mathjs 15.3.0 (#1791)', () => {
  it('every pair of scalar types, through multiply, divide and pow', () => {
    expectParity(conversionCases());
  });

  it('complex infinities, NaN and the edges of pow', () => {
    expectParity(edgeScalarCases());
  });

  it('matrices of bigints, booleans, strings and Units', () => {
    expectParity(entryTypeCases());
  });

  it('the right-hand sides and forms of the solvers', () => {
    expectParity(solverCases());
  }, 60_000);

  it('the vector forms of dot and kron, and the arguments of slu', () => {
    expectParity(productCases());
  });

  it('divide and pow of sparse and typed matrices', () => {
    expectParity(divideCases());
  });

  it('compares more than 2000 calls with the oracle', () => {
    expect(sweep.comparisons).toBeGreaterThan(2000);
  });
});
