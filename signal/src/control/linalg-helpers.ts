import { complexDivideParts } from '@danielsimonjr/mathts-core/internal';
interface ComplexPoint {
  re: number;
  im: number;
}
/** Complex subtraction. */
export function ctrlCSub(a: ComplexPoint, b: ComplexPoint): ComplexPoint {
  return { re: a.re - b.re, im: a.im - b.im };
}

/** Complex multiplication. */
export function ctrlCMul(a: ComplexPoint, b: ComplexPoint): ComplexPoint {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

/** Overflow-safe complex division via `@danielsimonjr/mathts-core/internal`. */
export function ctrlCDiv(a: ComplexPoint, b: ComplexPoint): ComplexPoint {
  if (b.re === 0 && b.im === 0) {
    return { re: Number.NaN, im: Number.NaN };
  }
  const out = { re: 0, im: 0 };
  complexDivideParts(a.re, a.im, b.re, b.im, out);
  return out;
}

/** Complex modulus `|z|`. */
export function cAbs(z: ComplexPoint): number {
  return Math.hypot(z.re, z.im);
}
/** Solve complex linear system `A X = B` (`n x n` complex `A`, `n x m` complex `B`). */
export function solveComplexMatrixSystem(
  A: readonly (readonly ComplexPoint[])[],
  B: readonly (readonly ComplexPoint[])[],
  name = 'solveComplexMatrixSystem'
): ComplexPoint[][] {
  const n = A.length;
  const cols = B.length > 0 ? B[0].length : 0;
  if (n === 0 || cols === 0) {
    return Array.from({ length: n }, () => Array.from({ length: cols }, () => ({ re: 0, im: 0 })));
  }
  const M: ComplexPoint[][] = A.map((row, i) => [
    ...row.map((c) => ({ re: c.re, im: c.im })),
    ...B[i].map((c) => ({ re: c.re, im: c.im })),
  ]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = cAbs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = cAbs(M[r][col]);
      if (v > best) {
        best = v;
        piv = r;
      }
    }
    if (!(best > 1e-15)) {
      throw new RangeError(`${name}: complex matrix is singular`);
    }
    if (piv !== col) {
      const tmp = M[col];
      M[col] = M[piv];
      M[piv] = tmp;
    }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = ctrlCDiv(M[r][col], diag);
      if (factor.re === 0 && factor.im === 0) continue;
      M[r][col] = { re: 0, im: 0 };
      for (let j = col + 1; j < n + cols; j++) {
        M[r][j] = ctrlCSub(M[r][j], ctrlCMul(factor, M[col][j]));
      }
    }
  }
  const X: ComplexPoint[][] = Array.from({ length: n }, () =>
    Array.from({ length: cols }, () => ({ re: 0, im: 0 }))
  );
  for (let i = n - 1; i >= 0; i--) {
    for (let k = 0; k < cols; k++) {
      let sum = M[i][n + k];
      for (let j = i + 1; j < n; j++) {
        sum = ctrlCSub(sum, ctrlCMul(M[i][j], X[j][k]));
      }
      X[i][k] = ctrlCDiv(sum, M[i][i]);
    }
  }
  return X;
}
