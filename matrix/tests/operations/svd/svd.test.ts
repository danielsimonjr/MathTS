/**
 * Singular Value Decomposition Tests
 *
 * Tests for SVD and related functions.
 */

import { describe, it, expect } from 'vitest';
import {
  svd,
  singularValues,
  pinv,
  lowRankApprox,
  cond,
  norm2,
  normFro as normFroFn,
} from '../../../src/operations/svd/svd.js';

/**
 * Helper: Frobenius norm
 */
function normFro(A: number[][]): number {
  return normFroFn(A);
}

/**
 * Helper: matrix multiplication
 */
function matmul(A: number[][], B: number[][]): number[][] {
  const m = A.length;
  const n = B[0].length;
  const p = B.length;
  const C = Array.from({ length: m }, () => new Array(n).fill(0));

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < p; k++) {
        C[i][j] += A[i][k] * B[k][j];
      }
    }
  }
  return C;
}

/**
 * Helper: transpose
 */
function transpose(A: number[][]): number[][] {
  const m = A.length;
  const n = A[0]?.length || 0;
  return Array.from({ length: n }, (_, j) => Array.from({ length: m }, (_, i) => A[i][j]));
}

/**
 * Helper: create diagonal matrix from vector
 */
function diag(s: number[], m: number, n: number): number[][] {
  const S = Array.from({ length: m }, () => new Array(n).fill(0));
  const k = Math.min(s.length, m, n);
  for (let i = 0; i < k; i++) {
    S[i][i] = s[i];
  }
  return S;
}

/**
 * Helper: check if matrix is orthogonal (Q'*Q = I)
 */
function isOrthogonal(Q: number[][], tolerance: number = 1e-6): boolean {
  const QTQ = matmul(transpose(Q), Q);
  const n = Q[0].length;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const expected = i === j ? 1 : 0;
      if (Math.abs(QTQ[i][j] - expected) > tolerance) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Helper: Frobenius norm of difference
 */
function matDiff(A: number[][], B: number[][]): number {
  let sum = 0;
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < A[i].length; j++) {
      sum += (A[i][j] - B[i][j]) ** 2;
    }
  }
  return Math.sqrt(sum);
}

describe('Singular Value Decomposition', () => {
  describe('Basic SVD', () => {
    it('should handle empty matrix', () => {
      const result = svd([]);

      expect(result.U).toEqual([]);
      expect(result.S).toEqual([]);
      expect(result.V).toEqual([]);
      expect(result.rank).toBe(0);
    });

    it('should compute SVD of 1x1 matrix', () => {
      const result = svd([[5]]);

      expect(result.S.length).toBe(1);
      expect(result.S[0]).toBeCloseTo(5);
      expect(result.rank).toBe(1);
    });

    it('should compute SVD of diagonal matrix', () => {
      const A = [
        [3, 0, 0],
        [0, 2, 0],
        [0, 0, 1],
      ];

      const result = svd(A);

      // Singular values should be diagonal elements in descending order
      expect(result.S[0]).toBeCloseTo(3);
      expect(result.S[1]).toBeCloseTo(2);
      expect(result.S[2]).toBeCloseTo(1);
    });

    it('should have non-negative singular values', () => {
      const A = [
        [-3, 0],
        [0, -2],
      ];

      const result = svd(A);

      for (const s of result.S) {
        expect(s).toBeGreaterThanOrEqual(0);
      }
    });

    it('should have singular values in descending order', () => {
      const A = [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ];

      const result = svd(A);

      for (let i = 1; i < result.S.length; i++) {
        expect(result.S[i - 1]).toBeGreaterThanOrEqual(result.S[i] - 1e-10);
      }
    });
  });

  describe("SVD factorization A = U*S*V'", () => {
    it("should satisfy A = U*S*V' for square matrix", () => {
      const A = [
        [1, 2],
        [3, 4],
      ];

      const { U, S, V } = svd(A);
      const m = A.length;
      const n = A[0].length;

      // Reconstruct A from SVD
      const Sigma = diag(S, m, n);
      const USV = matmul(matmul(U, Sigma), transpose(V));

      expect(matDiff(A, USV)).toBeLessThan(1e-10);
    });

    // fullMatrices: true (B-4, 2026-07-05) completes the thin factor to a square
    // orthonormal basis, so the rectangular-Σ reconstruction A = U·Σ·Vᵀ holds.
    it("should satisfy A = U*S*V' for tall matrix (fullMatrices: true)", () => {
      const A = [
        [1, 2],
        [3, 4],
        [5, 6],
      ];

      const { U, S, V } = svd(A, { fullMatrices: true });
      expect(U.length).toBe(3);
      expect(U[0].length).toBe(3); // completed to m×m
      // completed U is orthonormal: UᵀU = I
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          let dot = 0;
          for (let k = 0; k < 3; k++) dot += U[k][i] * U[k][j];
          expect(dot).toBeCloseTo(i === j ? 1 : 0, 9);
        }
      }
      const m = A.length;
      const n = A[0].length;

      const Sigma = diag(S, m, n);
      const USV = matmul(matmul(U, Sigma), transpose(V));

      // Use relative tolerance based on matrix norm
      const aNorm = normFro(A);
      expect(matDiff(A, USV)).toBeLessThan(1e-6 * aNorm);
    });

    it("should satisfy A = U*S*V' for wide matrix", () => {
      const A = [
        [1, 2, 3],
        [4, 5, 6],
      ];

      const { U, S, V } = svd(A);
      const m = A.length;
      const n = A[0].length;

      const Sigma = diag(S, m, n);
      const USV = matmul(matmul(U, Sigma), transpose(V));

      expect(matDiff(A, USV)).toBeLessThan(1e-10);
    });
  });

  describe('Orthogonality of U and V', () => {
    it('should have orthogonal U', () => {
      const A = [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 10], // Not 9 to avoid rank deficiency
      ];

      const { U } = svd(A);

      expect(isOrthogonal(U, 1e-8)).toBe(true);
    });

    it('should have orthogonal V', () => {
      const A = [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 10],
      ];

      const { V } = svd(A);

      expect(isOrthogonal(V, 1e-8)).toBe(true);
    });
  });

  describe('Rank computation', () => {
    it('should compute correct rank for full-rank matrix', () => {
      const A = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ];

      const result = svd(A);

      expect(result.rank).toBe(3);
    });

    it('should compute correct rank for rank-deficient matrix', () => {
      const A = [
        [1, 2, 3],
        [2, 4, 6], // 2 * row 1
        [3, 6, 9], // 3 * row 1
      ];

      const result = svd(A);

      expect(result.rank).toBe(1);
    });

    it('should compute correct rank for rank-2 matrix', () => {
      const A = [
        [1, 0, 1],
        [0, 1, 1],
        [1, 1, 2], // row1 + row2
      ];

      const result = svd(A);

      expect(result.rank).toBe(2);
    });
  });

  describe('singularValues function', () => {
    it('should return only singular values', () => {
      const A = [
        [3, 0],
        [4, 0],
      ];

      const S = singularValues(A);

      expect(S.length).toBe(2);
      expect(S[0]).toBeCloseTo(5); // sqrt(3² + 4²)
    });
  });

  describe('Pseudoinverse (pinv)', () => {
    it('should compute pseudoinverse of a zero matrix', () => {
      const A = [
        [0, 0, 0],
        [0, 0, 0],
      ];
      const Ainv = pinv(A);

      expect(Ainv.length).toBe(3);
      expect(Ainv[0].length).toBe(2);
      for (const row of Ainv) {
        for (const val of row) {
          expect(val).toBe(0);
        }
      }
    });

    it('should compute pseudoinverse of square matrix', () => {
      const A = [
        [1, 2],
        [3, 4],
      ];

      const Ainv = pinv(A);

      // A * A^+ * A should equal A
      const AAinvA = matmul(matmul(A, Ainv), A);
      expect(matDiff(A, AAinvA)).toBeLessThan(1e-10);
    });

    it('should compute pseudoinverse of tall matrix', () => {
      const A = [
        [1, 2],
        [3, 4],
        [5, 6],
      ];

      const Ainv = pinv(A);

      // Shape check
      expect(Ainv.length).toBe(2);
      expect(Ainv[0].length).toBe(3);

      // Moore-Penrose condition 1: A * A^+ * A = A
      const AAinvA = matmul(matmul(A, Ainv), A);
      expect(matDiff(A, AAinvA)).toBeLessThan(1e-10);

      // Moore-Penrose condition 2: A^+ * A * A^+ = A^+
      const AinvAAinv = matmul(matmul(Ainv, A), Ainv);
      expect(matDiff(Ainv, AinvAAinv)).toBeLessThan(1e-10);

      // Moore-Penrose condition 3: (A * A^+)^T = A * A^+
      const AAinv = matmul(A, Ainv);
      expect(matDiff(transpose(AAinv), AAinv)).toBeLessThan(1e-10);

      // Moore-Penrose condition 4: (A^+ * A)^T = A^+ * A
      const AinvA = matmul(Ainv, A);
      expect(matDiff(transpose(AinvA), AinvA)).toBeLessThan(1e-10);
    });

    it('should compute pseudoinverse of wide matrix', () => {
      const A = [
        [1, 2, 3],
        [4, 5, 6],
      ];

      const Ainv = pinv(A);

      // Shape check
      expect(Ainv.length).toBe(3);
      expect(Ainv[0].length).toBe(2);

      // Moore-Penrose condition 1: A * A^+ * A = A
      const AAinvA = matmul(matmul(A, Ainv), A);
      expect(matDiff(A, AAinvA)).toBeLessThan(1e-10);

      // Moore-Penrose condition 2: A^+ * A * A^+ = A^+
      const AinvAAinv = matmul(matmul(Ainv, A), Ainv);
      expect(matDiff(Ainv, AinvAAinv)).toBeLessThan(1e-10);

      // Moore-Penrose condition 3: (A * A^+)^T = A * A^+
      const AAinv = matmul(A, Ainv);
      expect(matDiff(transpose(AAinv), AAinv)).toBeLessThan(1e-10);

      // Moore-Penrose condition 4: (A^+ * A)^T = A^+ * A
      const AinvA = matmul(Ainv, A);
      expect(matDiff(transpose(AinvA), AinvA)).toBeLessThan(1e-10);
    });

    it('should handle rank-deficient matrix correctly', () => {
      // Rank 1 matrix
      const A = [
        [1, 2, 3],
        [2, 4, 6],
        [3, 6, 9],
      ];

      const Ainv = pinv(A);

      // Moore-Penrose condition 1: A * A^+ * A = A
      const AAinvA = matmul(matmul(A, Ainv), A);
      expect(matDiff(A, AAinvA)).toBeLessThan(1e-10);

      // Moore-Penrose condition 2: A^+ * A * A^+ = A^+
      const AinvAAinv = matmul(matmul(Ainv, A), Ainv);
      expect(matDiff(Ainv, AinvAAinv)).toBeLessThan(1e-10);

      // Moore-Penrose condition 3: (A * A^+)^T = A * A^+
      const AAinv = matmul(A, Ainv);
      expect(matDiff(transpose(AAinv), AAinv)).toBeLessThan(1e-10);

      // Moore-Penrose condition 4: (A^+ * A)^T = A^+ * A
      const AinvA = matmul(Ainv, A);
      expect(matDiff(transpose(AinvA), AinvA)).toBeLessThan(1e-10);
    });

    it('should compute pseudoinverse of a zero matrix', () => {
      const A = [
        [0, 0, 0],
        [0, 0, 0],
      ];

      const Ainv = pinv(A);

      expect(Ainv.length).toBe(3);
      expect(Ainv[0].length).toBe(2);

      // A zero matrix should have a zero pseudoinverse
      for (let i = 0; i < Ainv.length; i++) {
        for (let j = 0; j < Ainv[i].length; j++) {
          expect(Ainv[i][j]).toBe(0);
        }
      }
    });
  });

  describe('Low-rank approximation', () => {
    it('should create rank-1 approximation', () => {
      const A = [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ];

      const approx = lowRankApprox(A, 1);
      const { rank } = svd(approx);

      expect(rank).toBe(1);
    });

    it('should approximate original matrix', () => {
      const A = [
        [1, 2],
        [3, 4],
      ];

      const approx = lowRankApprox(A, 2);

      expect(matDiff(A, approx)).toBeLessThan(1e-10);
    });
  });

  describe('Condition number', () => {
    it('should compute condition number', () => {
      const A = [
        [1, 0],
        [0, 1],
      ];

      expect(cond(A)).toBeCloseTo(1);
    });

    it('should return Infinity for singular matrix', () => {
      const A = [
        [1, 2],
        [2, 4],
      ];

      expect(cond(A)).toBe(Infinity);
    });

    it('should detect ill-conditioned matrix', () => {
      const A = [
        [1, 0],
        [0, 1e-10],
      ];

      expect(cond(A)).toBeGreaterThan(1e9);
    });
  });

  describe('Matrix norms', () => {
    it('should compute spectral norm (2-norm)', () => {
      const A = [
        [3, 0],
        [4, 0],
      ];

      expect(norm2(A)).toBeCloseTo(5);
    });

    it('should compute Frobenius norm', () => {
      const A = [
        [1, 2],
        [3, 4],
      ];

      // sqrt(1 + 4 + 9 + 16) = sqrt(30)
      expect(normFro(A)).toBeCloseTo(Math.sqrt(30));
    });
  });

  describe('Float64Array input', () => {
    it('should throw for non-square Float64Array', () => {
      const A = new Float64Array([1, 2, 3]);

      expect(() => svd(A)).toThrow(/not a perfect square/);
    });

    it('should accept Float64Array', () => {
      // 2x2 matrix in row-major order
      const A = new Float64Array([1, 2, 3, 4]);

      const result = svd(A);

      expect(result.S.length).toBe(2);
    });
  });

  describe('Edge cases', () => {
    it('should trigger handleZero with zero on diagonal but non-negligible superdiagonal', () => {
      const A = [
        [0, 1, 0, 0],
        [0, 0, 2, 0],
        [0, 0, 0, 3],
        [0, 0, 0, 0],
      ];

      const result = svd(A);

      expect(result.S.length).toBe(4);
    });

    it('should handle zero matrix', () => {
      const A = [
        [0, 0],
        [0, 0],
      ];

      const result = svd(A);

      for (const s of result.S) {
        expect(s).toBeCloseTo(0);
      }
      expect(result.rank).toBe(0);
    });

    it('should handle matrix with one zero singular value', () => {
      const A = [
        [1, 1],
        [1, 1],
      ];

      const result = svd(A);

      // One singular value should be non-zero, one should be small/zero
      // sqrt(1^2 + 1^2 + 1^2 + 1^2) = 2, rank is 1
      expect(result.S[0]).toBeGreaterThan(0);
      expect(result.rank).toBe(1);
    });
  });

  // Known limitation: SVD has numerical stability issues with larger matrices.
  // The 5x5 test fails due to accumulated error in the QR iteration step.
  // The 4x6 test fails due to dimension mismatch in the sorting/transposition handling.
  // These require refactoring the Golub-Reinsch implementation.
  // See: https://github.com/danielsimonjr/mathts/issues (future issue)
  describe('Larger matrices', () => {
    it('should handle 5x5 matrix (square: thin U = full U)', () => {
      const A = [
        [5, 2, 1, 0, 0],
        [2, 5, 2, 1, 0],
        [1, 2, 5, 2, 1],
        [0, 1, 2, 5, 2],
        [0, 0, 1, 2, 5],
      ];

      const { U, S, V } = svd(A);

      // Verify reconstruction - use relative tolerance
      const Sigma = diag(S, 5, 5);
      const USV = matmul(matmul(U, Sigma), transpose(V));
      const aNorm = normFro(A);

      expect(matDiff(A, USV)).toBeLessThan(1e-4 * aNorm);
    });

    // fullMatrices: true (B-4, 2026-07-05): the wide case completes V to n×n.
    it('should handle 4x6 matrix (fullMatrices: true completes V)', () => {
      const A = [
        [1, 2, 3, 4, 5, 6],
        [7, 8, 9, 10, 11, 12],
        [13, 14, 15, 16, 17, 18],
        [19, 20, 21, 22, 23, 25],
      ];

      const { U, S, V } = svd(A, { fullMatrices: true });
      expect(V.length).toBe(6);
      expect(V[0].length).toBe(6); // completed to n×n
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 6; j++) {
          let dot = 0;
          for (let k = 0; k < 6; k++) dot += V[k][i] * V[k][j];
          expect(dot).toBeCloseTo(i === j ? 1 : 0, 9);
        }
      }

      // Verify reconstruction - use relative tolerance
      const Sigma = diag(S, 4, 6);
      const USV = matmul(matmul(U, Sigma), transpose(V));
      const aNorm = normFro(A);

      expect(matDiff(A, USV)).toBeLessThan(1e-4 * aNorm);
    });
  });
});

describe('Jacobi SVD with widely separated column norms', () => {
  it.each([100, 150, 200])('preserves diagonal factors at scales 1e±%i', (exponent) => {
    const small = 10 ** -exponent;
    const large = 10 ** exponent;
    const { S, U, V, rank } = svd([
      [small, 0],
      [0, large],
    ]);
    expect(S[0] / large).toBeCloseTo(1, 14);
    expect(S[1] / small).toBeCloseTo(1, 14);
    expect(Math.hypot(U[0][1], U[1][1])).toBeCloseTo(1, 14);
    expect(Math.hypot(V[0][1], V[1][1])).toBeCloseTo(1, 14);
    expect(rank).toBe(1);
  });

  it.each([100, 200])(
    'orthogonalizes even a tiny correlated column at scales 1e±%i',
    (exponent) => {
      const small = 10 ** -exponent;
      const large = 10 ** exponent;
      const { S, U } = svd([
        [small, large],
        [small, 0],
      ]);
      expect(S[0] / large).toBeCloseTo(1, 14);
      expect(S[1] / small).toBeCloseTo(1, 14);
      expect(U[0][0] * U[0][1] + U[1][0] * U[1][1]).toBeCloseTo(0, 14);
    }
  );
});
