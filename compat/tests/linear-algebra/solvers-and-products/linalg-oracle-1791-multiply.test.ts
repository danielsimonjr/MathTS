/**
 * #1791 — `multiply` of the compat instance against the real mathjs 15.3.0: every pair of
 * storage formats (Array, DenseMatrix, SparseMatrix), with and without a datatype, on number,
 * BigNumber, Fraction and Complex entries; vector by matrix, matrix by vector, vector by
 * vector, a scalar on either side, more than two arguments, and the dimension errors. The
 * rendering and the comparison are in `helpers/linalg-oracle-1791.ts`; no expected value is
 * typed by hand.
 */
import { runtimeFunction } from '../../helpers/runtime-surface.js';
import { describe, expect, it } from 'vitest';
import {
  entries,
  expectParity,
  sweep,
  type Case,
  type Entry,
  type Kind,
  type Lib,
} from '../../helpers/linalg-oracle-1791.js';

/** The datatype name that mathjs gives a matrix of each kind of entry. */
const DATATYPE: Record<Kind, string> = {
  number: 'number',
  big: 'BigNumber',
  frac: 'Fraction',
  cplx: 'Complex',
};

type Shape = 'arr' | 'dense' | 'sparse' | 'denseT' | 'sparseT';
const SHAPES: readonly Shape[] = ['arr', 'dense', 'sparse', 'denseT', 'sparseT'];

/** A value of a kind and a shape; a vector has no sparse shape in mathjs. */
function make(kind: Kind, shape: Shape, data: Entry[][] | Entry[]): (m: Lib) => unknown {
  return (m) => {
    const values = entries(m, kind, data);
    switch (shape) {
      case 'arr':
        return values;
      case 'dense':
        return m.matrix(values);
      case 'sparse':
        return m.sparse(values);
      case 'denseT':
        return m.matrix(values, 'dense', DATATYPE[kind]);
      case 'sparseT':
        return m.sparse(values, DATATYPE[kind]);
    }
  };
}

/** Entries with zeros in them, so that the sparse loops skip some and keep others. */
const complexOf = (rows: number[][]): Entry[][] =>
  rows.map((row) => row.map((x, j): Entry => (x === 0 ? 0 : [x, j - 1])));
const A23: number[][] = [
  [1, 0, -2],
  [0, 3, 4],
];
const B32: number[][] = [
  [2, 0],
  [0, -1],
  [5, 3],
];
const B33: number[][] = [
  [0, 1, 0],
  [2, 0, 0],
  [0, 0, -3],
];
const V3: number[] = [3, 0, -1];
const V2: number[] = [1, 2];

function matrixData(kind: Kind, rows: number[][]): Entry[][] {
  return kind === 'cplx' ? complexOf(rows) : rows;
}
function vectorData(kind: Kind, values: number[]): Entry[] {
  return kind === 'cplx' ? values.map((x, j): Entry => (x === 0 ? 0 : [x, j])) : values;
}

const KINDS: readonly Kind[] = ['number', 'big', 'frac', 'cplx'];

function storagePairCases(): Case[] {
  const cases: Case[] = [];
  for (const kind of KINDS) {
    for (const sa of SHAPES) {
      for (const sb of SHAPES) {
        const label = `${kind} ${sa}x${sb}`;
        const a = make(kind, sa, matrixData(kind, A23));
        const b = make(kind, sb, matrixData(kind, B32));
        const b3 = make(kind, sb, matrixData(kind, B33));
        cases.push({ fn: 'multiply', label: `${label} 2x3*3x2`, args: (m) => [a(m), b(m)] });
        cases.push({ fn: 'multiply', label: `${label} 2x3*3x3`, args: (m) => [a(m), b3(m)] });
        // The dimension error of two matrices.
        cases.push({ fn: 'multiply', label: `${label} 2x3*2x3`, args: (m) => [a(m), a(m)] });
        if (sb !== 'sparse' && sb !== 'sparseT') {
          // A matrix by a vector, a vector by a matrix, and their dimension errors.
          const v = make(kind, sb, vectorData(kind, V3));
          const w = make(kind, sb, vectorData(kind, V2));
          cases.push({ fn: 'multiply', label: `${label} M*v`, args: (m) => [a(m), v(m)] });
          cases.push({ fn: 'multiply', label: `${label} M*w`, args: (m) => [a(m), w(m)] });
          cases.push({ fn: 'multiply', label: `${label} w*M`, args: (m) => [w(m), a(m)] });
          cases.push({ fn: 'multiply', label: `${label} v*M`, args: (m) => [v(m), a(m)] });
        }
        if (sa !== 'sparse' && sa !== 'sparseT' && sb !== 'sparse' && sb !== 'sparseT') {
          const v = make(kind, sa, vectorData(kind, V3));
          const u = make(kind, sb, vectorData(kind, [1, -2, 4]));
          const w = make(kind, sb, vectorData(kind, V2));
          cases.push({ fn: 'multiply', label: `${label} v*u`, args: (m) => [v(m), u(m)] });
          cases.push({ fn: 'multiply', label: `${label} v*w`, args: (m) => [v(m), w(m)] });
        }
      }
      // A scalar on either side, and more than two arguments.
      const a = make(kind, sa, matrixData(kind, A23));
      const s = (m: Lib): unknown => entries(m, kind, [3])[0];
      cases.push({ fn: 'multiply', label: `${kind} ${sa}*s`, args: (m) => [a(m), s(m)] });
      cases.push({ fn: 'multiply', label: `${kind} s*${sa}`, args: (m) => [s(m), a(m)] });
      cases.push({ fn: 'multiply', label: `${kind} ${sa}*0`, args: (m) => [a(m), 0] });
      cases.push({
        fn: 'multiply',
        label: `${kind} s*${sa}*B*s`,
        args: (m) => [s(m), a(m), make(kind, sa, matrixData(kind, B32))(m), s(m)],
      });
    }
  }
  return cases;
}

/** Matrices whose datatypes differ: the multiply loops resolve the addition per sum. */
function mixedCases(): Case[] {
  const cases: Case[] = [];
  const pairs: [Kind, Kind][] = [
    ['number', 'big'],
    ['big', 'number'],
    ['number', 'cplx'],
    ['cplx', 'number'],
    ['number', 'frac'],
    ['frac', 'number'],
  ];
  for (const [ka, kb] of pairs) {
    for (const sa of SHAPES) {
      for (const sb of SHAPES) {
        const label = `${ka}/${kb} ${sa}x${sb}`;
        const a = make(ka, sa, matrixData(ka, A23));
        const b = make(kb, sb, matrixData(kb, B32));
        cases.push({ fn: 'multiply', label, args: (m) => [a(m), b(m)] });
        if (sb !== 'sparse' && sb !== 'sparseT') {
          const v = make(kb, sb, vectorData(kb, V3));
          const w = make(kb, sb, vectorData(kb, V2));
          cases.push({ fn: 'multiply', label: `${label} M*v`, args: (m) => [a(m), v(m)] });
          cases.push({ fn: 'multiply', label: `${label} w*M`, args: (m) => [w(m), a(m)] });
        }
      }
    }
  }
  return cases;
}

/** Empty operands, the higher-dimensional errors and sparse vectors (column matrices). */
function edgeCases(): Case[] {
  const cases: Case[] = [];
  const cube = [
    [
      [1, 2],
      [3, 4],
    ],
    [
      [5, 6],
      [7, 8],
    ],
  ];
  for (const sa of ['arr', 'dense'] as const) {
    const wrap = (m: Lib, x: unknown): unknown => (sa === 'arr' ? x : m.matrix(x));
    cases.push({ fn: 'multiply', label: `${sa} [] * []`, args: (m) => [wrap(m, []), wrap(m, [])] });
    cases.push({
      fn: 'multiply',
      label: `${sa} 3-D * M`,
      args: (m) => [wrap(m, cube), wrap(m, B32)],
    });
    cases.push({
      fn: 'multiply',
      label: `${sa} M * 3-D`,
      args: (m) => [wrap(m, B32), wrap(m, cube)],
    });
    cases.push({
      fn: 'multiply',
      label: `${sa} v * 3-D`,
      args: (m) => [wrap(m, V2), wrap(m, cube)],
    });
    cases.push({
      fn: 'multiply',
      label: `${sa} v * sparse`,
      args: (m) => [wrap(m, V3), m.sparse(B32)],
    });
  }
  // A pattern matrix (a SparseMatrix with no values) by a scalar, a vector and a dense matrix:
  // mathjs rejects each of them.
  const pattern = (m: Lib): unknown =>
    new (runtimeFunction<new (data: object) => unknown>(m.SparseMatrix))({
      index: [0, 1, 0],
      ptr: [0, 2, 3],
      size: [2, 2],
    });
  const square = (m: Lib): unknown =>
    m.matrix([
      [1, 2],
      [3, 4],
    ]);
  cases.push({ fn: 'multiply', label: 'pattern * 2', args: (m) => [pattern(m), 2] });
  cases.push({ fn: 'multiply', label: '2 * pattern', args: (m) => [2, pattern(m)] });
  cases.push({ fn: 'multiply', label: 'dense * pattern', args: (m) => [square(m), pattern(m)] });
  cases.push({ fn: 'multiply', label: 'pattern * dense', args: (m) => [pattern(m), square(m)] });
  cases.push({
    fn: 'multiply',
    label: 'pattern * vector',
    args: (m) => [pattern(m), m.matrix([1, 2])],
  });
  for (const kind of KINDS) {
    for (const shape of ['sparse', 'sparseT'] as const) {
      const a = make(kind, shape, matrixData(kind, A23));
      const col = make(
        kind,
        shape,
        vectorData(kind, V3).map((x) => [x])
      );
      const zeroCol = make(kind, shape, [[0], [0], [0]]);
      cases.push({ fn: 'multiply', label: `${kind} ${shape} M*col`, args: (m) => [a(m), col(m)] });
      cases.push({
        fn: 'multiply',
        label: `${kind} ${shape} M*0col`,
        args: (m) => [a(m), zeroCol(m)],
      });
      cases.push({
        fn: 'multiply',
        label: `${kind} ${shape} M*dense v`,
        args: (m) => [a(m), m.matrix(entries(m, kind, vectorData(kind, V3)))],
      });
      cases.push({
        fn: 'multiply',
        label: `${kind} ${shape} M*typed v`,
        args: (m) => [
          a(m),
          m.matrix(entries(m, kind, vectorData(kind, V3)), 'dense', DATATYPE[kind]),
        ],
      });
    }
  }
  return cases;
}

describe('multiply equals mathjs 15.3.0 on every storage pair (#1791)', () => {
  it('matrices, vectors and scalars of one kind, with and without a datatype', () => {
    expectParity(storagePairCases());
  }, 60_000);

  it('matrices of two kinds', () => {
    expectParity(mixedCases());
  }, 60_000);

  it('empty, higher-dimensional and sparse-column operands', () => {
    expectParity(edgeCases());
  });

  it('compares more than 1000 calls with the oracle', () => {
    expect(sweep.comparisons).toBeGreaterThan(1000);
  });
});
