/**
 * #1791 — the argument forms of the compat linear algebra against the real mathjs 15.3.0: every
 * Array / Matrix combination of `sylvester` and `lyap`, the vector and matrix norms for every
 * `p`, `eigs` of typed and mixed-type matrices, `det` and `inv` of scalars and one-entry
 * operands, and `lup` and `lusolve` on sparse matrices that need row swaps. The rendering and the
 * comparison are in `helpers/linalg-oracle-1791.ts`; no expected value is typed by hand.
 */
import { describe, expect, it } from 'vitest';
import {
  expectParity,
  sweep,
  useSeededRandom,
  type Case,
  type Lib,
} from '../../helpers/linalg-oracle-1791.js';

useSeededRandom();

const A = [
  [-1, 2],
  [0.5, -3],
];
const B = [
  [-2, 1],
  [0, -1],
];
const C = [
  [1, 0],
  [2, 1],
];

type Form = 'arr' | 'mat';
const pick = (form: Form, data: number[][]) => (m: Lib) => (form === 'arr' ? data : m.matrix(data));

function equationCases(): Case[] {
  const cases: Case[] = [];
  for (const fa of ['arr', 'mat'] as const) {
    for (const fb of ['arr', 'mat'] as const) {
      for (const fc of ['arr', 'mat'] as const) {
        cases.push({
          fn: 'sylvester',
          label: `${fa}, ${fb}, ${fc}`,
          args: (m) => [pick(fa, A)(m), pick(fb, B)(m), pick(fc, C)(m)],
        });
      }
      cases.push({
        fn: 'lyap',
        label: `${fa}, ${fb}`,
        args: (m) => [pick(fa, A)(m), pick(fb, C)(m)],
      });
    }
  }
  return cases;
}

function normCases(): Case[] {
  const cases: Case[] = [];
  const values: [string, (m: Lib) => unknown][] = [
    ['vector', () => [3, -4, 0, 1]],
    ['vector matrix', (m) => m.matrix([3, -4, 0, 1])],
    ['boolean vector', () => [true, false, true]],
    ['BigNumber vector', (m) => [m.bignumber(3), m.bignumber(-4)]],
    ['Complex vector', (m) => [m.complex(3, 4), m.complex(0, -1)]],
    ['empty vector', () => []],
    ['matrix', () => A],
    ['dense matrix', (m) => m.matrix(A)],
    ['sparse matrix', (m) => m.sparse(A)],
    ['number', () => -3],
    ['boolean', () => true],
    ['BigNumber', (m) => m.bignumber(-3)],
    ['Complex', (m) => m.complex(3, -4)],
    ['Fraction', (m) => m.fraction(-1, 3)],
    ['3-D', () => [[[1, 2]], [[3, 4]]]],
  ];
  const ps: unknown[] = [1, 2, 3, 0.5, -1, 0, Infinity, -Infinity, 'inf', '-inf', 'fro', 'foo'];
  for (const [label, x] of values) {
    cases.push({ fn: 'norm', label, args: (m) => [x(m)] });
    for (const p of ps) {
      cases.push({ fn: 'norm', label: `${label}, ${String(p)}`, args: (m) => [x(m), p] });
    }
    cases.push({ fn: 'norm', label: `${label}, BigNumber 2`, args: (m) => [x(m), m.bignumber(2)] });
  }
  return cases;
}

function eigsCases(): Case[] {
  const cases: Case[] = [];
  const matrices: [string, (m: Lib) => unknown][] = [
    ['number datatype', (m) => m.matrix(A, 'dense', 'number')],
    [
      'BigNumber datatype',
      (m) =>
        m.matrix(
          A.map((row) => row.map((x) => m.bignumber(x))),
          'dense',
          'BigNumber'
        ),
    ],
    [
      'Complex datatype',
      (m) =>
        m.matrix(
          A.map((row) => row.map((x) => m.complex(x, 1))),
          'dense',
          'Complex'
        ),
    ],
    [
      'numbers and Fractions',
      (m) => [
        [1, m.fraction(1, 2)],
        [m.fraction(1, 3), 2],
      ],
    ],
    [
      'numbers and BigNumbers',
      (m) => [
        [1, m.bignumber(2)],
        [m.bignumber(2), 3],
      ],
    ],
    [
      'BigNumbers and Complex',
      (m) => [
        [m.bignumber(1), m.complex(0, 1)],
        [m.complex(0, -1), m.bignumber(2)],
      ],
    ],
    [
      'numbers and Complex',
      (m) => [
        [1, m.complex(2, 1)],
        [m.complex(2, -1), 3],
      ],
    ],
    [
      'a string entry',
      () => [
        [1, 'a'],
        ['b', 2],
      ],
    ],
    [
      'a boolean entry',
      () => [
        [1, true],
        [true, 2],
      ],
    ],
  ];
  for (const [label, x] of matrices) {
    cases.push({ fn: 'eigs', label, args: (m) => [x(m)] });
    cases.push({
      fn: 'eigs',
      label: `${label}, no vectors`,
      args: (m) => [x(m), { eigenvectors: false }],
    });
  }
  return cases;
}

function smallCases(): Case[] {
  const cases: Case[] = [];
  const values: [string, (m: Lib) => unknown][] = [
    ['number', () => 4],
    ['BigNumber', (m) => m.bignumber(4)],
    ['Complex', (m) => m.complex(1, 2)],
    ['one-entry vector', () => [4]],
    ['one-entry vector matrix', (m) => m.matrix([4])],
    ['one-entry matrix', () => [[4]]],
    ['vector', () => [1, 2]],
    ['vector matrix', (m) => m.matrix([1, 2])],
    ['zero', () => [[0]]],
    ['empty', () => [[]]],
    ['3-D', () => [[[1]]]],
  ];
  for (const [label, x] of values) {
    for (const fn of ['det', 'inv', 'trace', 'transpose', 'ctranspose', 'pinv', 'sqrtm', 'expm']) {
      cases.push({ fn, label, args: (m) => [x(m)] });
    }
  }
  return cases;
}

/** Sparse matrices whose LU decomposition swaps rows with and without stored entries. */
function sparseLuCases(): Case[] {
  const cases: Case[] = [];
  const matrices: number[][][] = [
    [
      [0, 1, 0],
      [2, 0, 0],
      [0, 0, 3],
    ],
    [
      [0, 0, 1],
      [0, 2, 0],
      [3, 0, 0],
    ],
    [
      [1, 0, 2],
      [0, 0, 4],
      [5, 6, 0],
    ],
    [
      [0, 2, 0, 1],
      [3, 0, 0, 0],
      [0, 0, 0, 4],
      [0, 1, 5, 0],
    ],
    [
      [1e-3, 0, 1],
      [1, 0, 0],
      [0, 1, 1],
    ],
  ];
  for (const data of matrices) {
    const label = JSON.stringify(data);
    const rhs = data.map((_, i) => i + 1);
    cases.push({ fn: 'lup', label, args: (m) => [m.sparse(data)] });
    cases.push({ fn: 'lusolve', label, args: (m) => [m.sparse(data), rhs] });
    cases.push({ fn: 'det', label, args: (m) => [m.sparse(data)] });
    cases.push({ fn: 'inv', label, args: (m) => [m.sparse(data)] });
  }
  return cases;
}

describe('the argument forms of the linear algebra equal mathjs 15.3.0 (#1791)', () => {
  it('sylvester and lyap on every Array / Matrix combination', () => {
    expectParity(equationCases());
  });

  it('the vector and matrix norms for every p', () => {
    expectParity(normCases());
  });

  it('eigs of typed and mixed-type matrices', () => {
    expectParity(eigsCases());
  });

  it('scalars, one-entry, empty and 3-D operands', () => {
    expectParity(smallCases());
  });

  it('LU decompositions of sparse matrices with row swaps', () => {
    expectParity(sparseLuCases());
  });

  it('compares more than 300 calls with the oracle', () => {
    expect(sweep.comparisons).toBeGreaterThan(300);
  });
});
