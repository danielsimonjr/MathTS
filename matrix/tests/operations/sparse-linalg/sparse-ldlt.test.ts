import { describe, expect, it } from 'vitest';
import { DenseMatrix } from '../../../src/types/DenseMatrix.js';
import { SparseMatrix } from '../../../src/types/SparseMatrix.js';
import {
  spldlt,
  spsolveSymmetric,
  type SparseLDLT,
} from '../../../src/operations/sparse-linalg/sparse-ldlt.js';

function denseToSparse(rows: number[][]): SparseMatrix {
  const m = rows.length;
  const n = m === 0 ? 0 : rows[0].length;
  return SparseMatrix.fromDense(DenseMatrix.fromArray(rows, [m, n]));
}

function matVec(A: number[][], x: number[]): number[] {
  const n = A.length;
  const y = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) {
      sum += A[i][j] * x[j];
    }
    y[i] = sum;
  }
  return y;
}

function vecNorm2(v: number[]): number {
  let sum = 0;
  for (let i = 0; i < v.length; i++) sum += v[i] * v[i];
  return Math.sqrt(sum);
}

function relativeResidual(A: number[][], x: number[], b: number[]): number {
  const ax = matVec(A, x);
  const diff = ax.map((v, i) => v - b[i]);
  const nb = vecNorm2(b);
  return nb === 0 ? vecNorm2(diff) : vecNorm2(diff) / nb;
}

function denseSolve(A: number[][], b: number[]): number[] {
  const n = A.length;
  const aug = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivRow = col;
    let maxVal = Math.abs(aug[col][col]);
    for (let r = col + 1; r < n; r++) {
      const av = Math.abs(aug[r][col]);
      if (av > maxVal) {
        maxVal = av;
        pivRow = r;
      }
    }
    if (pivRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivRow];
      aug[pivRow] = tmp;
    }
    const diag = aug[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = aug[r][col] / diag;
      for (let c = col; c <= n; c++) {
        aug[r][c] -= f * aug[col][c];
      }
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = aug[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= aug[i][j] * x[j];
    }
    x[i] = sum / aug[i][i];
  }
  return x;
}

function reconstructFactorError(A: number[][], factor: SparseLDLT): number {
  const n = A.length;
  const L = factor.L.toDense().toArray() as number[][];
  const D = factor.D.toDense().toArray() as number[][];
  const p = factor.perm;

  // Compute LD = L * D
  const LD: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      if (L[i][k] === 0) continue;
      for (let j = 0; j < n; j++) {
        if (D[k][j] === 0) continue;
        LD[i][j] += L[i][k] * D[k][j];
      }
    }
  }

  // Compare LD * L^T against P * A * P^T
  let maxErr = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let val = 0;
      for (let k = 0; k < n; k++) {
        val += LD[i][k] * L[j][k];
      }
      const err = Math.abs(val - A[p[i]][p[j]]);
      if (err > maxErr) maxErr = err;
    }
  }
  return maxErr;
}

function parseSimpleSymmetricMatrixMarket(text: string): number[][] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('%'));
  const [nStr, mStr] = lines[0].split(/\s+/);
  const n = Number(nStr);
  const m = Number(mStr);
  if (n !== m) throw new Error('Expected square matrix');
  const A: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let k = 1; k < lines.length; k++) {
    const [rStr, cStr, vStr] = lines[k].split(/\s+/);
    const r = Number(rStr) - 1;
    const c = Number(cStr) - 1;
    const v = Number(vStr);
    A[r][c] = v;
    A[c][r] = v;
  }
  return A;
}

describe('sparse-ldlt', () => {
  it('handles empty 0x0 matrix', () => {
    const A = new SparseMatrix(0, 0, [], [], [0]);
    const factor = spldlt(A);
    expect(factor.shape).toEqual([0, 0]);
    expect(factor.nnz).toBe(0);
    expect(factor.inertia).toEqual({ positive: 0, negative: 0, zero: 0 });
    expect(factor.isSingular).toBe(false);
    expect(factor.solve([])).toEqual([]);
  });

  it('handles 1x1 positive, negative, and zero matrices', () => {
    const pos = spldlt(denseToSparse([[4]]));
    expect(pos.inertia).toEqual({ positive: 1, negative: 0, zero: 0 });
    expect(pos.isSingular).toBe(false);
    expect(pos.solve([8])).toEqual([2]);

    const neg = spldlt(denseToSparse([[-5]]));
    expect(neg.inertia).toEqual({ positive: 0, negative: 1, zero: 0 });
    expect(neg.isSingular).toBe(false);
    expect(neg.solve([10])).toEqual([-2]);

    const zero = spldlt(denseToSparse([[0]]));
    expect(zero.inertia).toEqual({ positive: 0, negative: 0, zero: 1 });
    expect(zero.isSingular).toBe(true);
    expect(() => zero.solve([1])).toThrow();
  });

  it('factorizes and solves a symmetric positive definite (SPD) system', () => {
    const A = [
      [4, -1, 0, -1],
      [-1, 4, -1, 0],
      [0, -1, 4, -1],
      [-1, 0, -1, 4],
    ];
    const b = [2, 2, 2, 2];
    const factor = spldlt(denseToSparse(A));
    expect(factor.inertia).toEqual({ positive: 4, negative: 0, zero: 0 });
    expect(factor.isSingular).toBe(false);
    expect(reconstructFactorError(A, factor)).toBeLessThan(1e-12);

    const x = factor.solve(b) as number[];
    const xRef = denseSolve(A, b);
    expect(relativeResidual(A, x, b)).toBeLessThan(1e-12);
    for (let i = 0; i < b.length; i++) {
      expect(x[i]).toBeCloseTo(xRef[i], 12);
    }
  });

  it('handles saddle-point KKT system with zero diagonal block via 2x2 pivoting', () => {
    // [[H, B^T], [B, 0]] with H = 2*I_2, B = [[1, 0], [0, 1]] => inertia (2, 2, 0)
    const A = [
      [2, 0, 1, 0],
      [0, 2, 0, 1],
      [1, 0, 0, 0],
      [0, 1, 0, 0],
    ];
    const b = [3, 5, 1, 2];
    const factor = spldlt(denseToSparse(A), { ordering: 'NATURAL' });
    expect(factor.inertia).toEqual({ positive: 2, negative: 2, zero: 0 });
    expect(factor.isSingular).toBe(false);
    expect(reconstructFactorError(A, factor)).toBeLessThan(1e-12);

    const x = factor.solve(b) as number[];
    const xRef = denseSolve(A, b);
    expect(relativeResidual(A, x, b)).toBeLessThan(1e-12);
    for (let i = 0; i < b.length; i++) {
      expect(x[i]).toBeCloseTo(xRef[i], 12);
    }
  });

  it('handles pure 2x2 off-diagonal symmetric indefinite matrix', () => {
    const A = [
      [0, 3],
      [3, 0],
    ];
    const b = [6, 9];
    const factor = spldlt(denseToSparse(A), { ordering: 'NATURAL' });
    expect(factor.inertia).toEqual({ positive: 1, negative: 1, zero: 0 });
    expect(factor.isSingular).toBe(false);
    expect(reconstructFactorError(A, factor)).toBeLessThan(1e-12);

    const x = factor.solve(b) as number[];
    expect(x[0]).toBeCloseTo(3, 12);
    expect(x[1]).toBeCloseTo(2, 12);
  });

  it('handles negative definite matrices', () => {
    const A = [
      [-4, 1, 0],
      [1, -4, 1],
      [0, 1, -4],
    ];
    const b = [-3, -2, -3];
    const factor = spldlt(denseToSparse(A));
    expect(factor.inertia).toEqual({ positive: 0, negative: 3, zero: 0 });
    expect(factor.isSingular).toBe(false);
    expect(reconstructFactorError(A, factor)).toBeLessThan(1e-12);

    const x = factor.solve(b) as number[];
    expect(relativeResidual(A, x, b)).toBeLessThan(1e-12);
  });

  it('detects singular symmetric matrices and reports zero inertia', () => {
    const A = [
      [1, 2, 0],
      [2, 4, 0],
      [0, 0, -3],
    ];
    const factor = spldlt(denseToSparse(A));
    expect(factor.isSingular).toBe(true);
    expect(factor.inertia.zero).toBe(1);
    expect(factor.inertia.positive).toBe(1);
    expect(factor.inertia.negative).toBe(1);
    expect(() => factor.solve([1, 2, 3])).toThrow();
  });

  it('solves badly conditioned symmetric indefinite systems accurately', () => {
    const eps = 1e-8;
    const A = [
      [1, 0, 1, 0],
      [0, eps, 0, 1],
      [1, 0, -1, 0],
      [0, 1, 0, -eps],
    ];
    const xTrue = [1, -2, 3, -4];
    const b = matVec(A, xTrue);
    const x = spsolveSymmetric(denseToSparse(A), b) as number[];
    expect(relativeResidual(A, x, b)).toBeLessThan(1e-10);
    for (let i = 0; i < xTrue.length; i++) {
      expect(x[i]).toBeCloseTo(xTrue[i], 6);
    }
  });

  it('supports all RHS formats', () => {
    const A = [
      [3, 1, 0],
      [1, -2, 1],
      [0, 1, 4],
    ];
    const spA = denseToSparse(A);
    const factor = spldlt(spA);
    const b1 = [4, 0, 5];
    const b2 = [1, -1, 2];

    const xArr = factor.solve(b1) as number[];
    const xF64 = factor.solve(new Float64Array(b1)) as number[];
    const x2d = factor.solve([
      [b1[0], b2[0]],
      [b1[1], b2[1]],
      [b1[2], b2[2]],
    ]) as number[][];
    const xDense = factor.solve(
      DenseMatrix.fromArray(
        [
          [b1[0], b2[0]],
          [b1[1], b2[1]],
          [b1[2], b2[2]],
        ],
        [3, 2]
      )
    ) as number[][];
    const xSparse = factor.solve(
      denseToSparse([
        [b1[0], b2[0]],
        [b1[1], b2[1]],
        [b1[2], b2[2]],
      ])
    ) as number[][];

    expect(relativeResidual(A, xArr, b1)).toBeLessThan(1e-12);
    expect(xF64).toEqual(xArr);
    for (let i = 0; i < 3; i++) {
      expect(x2d[i][0]).toBeCloseTo(xArr[i], 12);
      expect(xDense[i][0]).toBeCloseTo(xArr[i], 12);
      expect(xSparse[i][0]).toBeCloseTo(xArr[i], 12);
    }
  });

  it('supports SYMAMD, SYMRCM, and NATURAL orderings', () => {
    const A = [
      [0, 1, 0, 2, 0],
      [1, 3, -1, 0, 0],
      [0, -1, -4, 1, 1],
      [2, 0, 1, 0, -2],
      [0, 0, 1, -2, 5],
    ];
    const b = [1, 2, -1, 3, -2];
    const spA = denseToSparse(A);
    for (const ordering of ['SYMAMD', 'SYMRCM', 'NATURAL'] as const) {
      const factor = spldlt(spA, { ordering });
      expect(reconstructFactorError(A, factor)).toBeLessThan(1e-12);
      const x = factor.solve(b) as number[];
      expect(relativeResidual(A, x, b)).toBeLessThan(1e-12);
      expect(factor.inertia.positive + factor.inertia.negative + factor.inertia.zero).toBe(5);
    }
  });

  it('rejects non-symmetric matrices when checkSymmetry is true', () => {
    const A = [
      [1, 2],
      [3, 4],
    ];
    expect(() => spldlt(denseToSparse(A), { checkSymmetry: true })).toThrow(/symmetric/i);
  });

  it('solves a self-authored Matrix Market symmetric indefinite fixture', () => {
    const mm = [
      '%%MatrixMarket matrix coordinate real symmetric',
      '% Self-authored 5x5 symmetric indefinite fixture',
      '5 5 8',
      '1 1 0.0',
      '2 1 1.0',
      '2 2 2.0',
      '3 2 -1.0',
      '3 3 -3.0',
      '4 3 2.0',
      '4 4 0.0',
      '5 4 1.5',
      '5 5 4.0',
    ].join('\n');
    const A = parseSimpleSymmetricMatrixMarket(mm);
    const xTrue = [1, -1, 2, -2, 0.5];
    const b = matVec(A, xTrue);
    const factor = spldlt(denseToSparse(A));
    expect(reconstructFactorError(A, factor)).toBeLessThan(1e-12);
    const x = factor.solve(b) as number[];
    expect(relativeResidual(A, x, b)).toBeLessThan(1e-12);
    for (let i = 0; i < xTrue.length; i++) {
      expect(x[i]).toBeCloseTo(xTrue[i], 12);
    }
  });

  it('solves a larger sparse indefinite banded system (n = 80)', () => {
    const n = 80;
    const rows: number[] = [];
    const cols: number[] = [];
    const vals: number[] = [];
    const A: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      // Alternate positive and negative/zero diagonals for genuine indefiniteness
      const d = i % 3 === 0 ? 0 : i % 2 === 0 ? 4 : -4;
      if (d !== 0) {
        rows.push(i);
        cols.push(i);
        vals.push(d);
        A[i][i] = d;
      }
      if (i + 1 < n) {
        rows.push(i, i + 1);
        cols.push(i + 1, i);
        vals.push(1.25, 1.25);
        A[i][i + 1] = 1.25;
        A[i + 1][i] = 1.25;
      }
    }
    const spA = denseToSparse(A);
    const xTrue = Array.from({ length: n }, (_, i) => ((i % 7) - 3) * 0.5);
    const b = matVec(A, xTrue);
    const factor = spldlt(spA);
    expect(factor.isSingular).toBe(false);
    expect(factor.inertia.positive + factor.inertia.negative).toBe(n);
    const x = factor.solve(b) as number[];
    expect(relativeResidual(A, x, b)).toBeLessThan(1e-11);
  });
});
