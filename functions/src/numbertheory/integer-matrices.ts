/**
 * Integer normal forms: row-style Hermite normal form, Smith normal form (with
 * invariant factors) and the LLL lattice-basis reduction over floats.
 */

import { HermiteReduce, SmithReduce } from '@danielsimonjr/mathts-matrix';

/**
 * Row-style Hermite normal form (upper-triangular echelon form obtained by
 * unimodular row operations): positive pivots, and entries above each pivot
 * reduced into [0, pivot).
 */
export function hermiteNormalForm(A: ReadonlyArray<readonly (number | bigint)[]>): bigint[][] {
  return HermiteReduce(A);
}

/**
 * Smith normal form: diagonal matrix D with d1 | d2 | ... (positive, zero
 * padding allowed) equivalent to A under unimodular row and column operations.
 * `invariants` lists the diagonal entries d1..d_min(m,n).
 */
export function smithNormalForm(A: ReadonlyArray<readonly (number | bigint)[]>): {
  D: bigint[][];
  invariants: bigint[];
} {
  const D = SmithReduce(A);
  const size = Math.min(D.length, D.length === 0 ? 0 : D[0].length);
  return { D, invariants: Array.from({ length: size }, (_, t) => D[t][t]) };
}

/**
 * LLL reduction of a lattice basis given as row vectors (Lenstra–Lenstra–Lovász
 * with Lovász parameter `delta`, default 0.75), in floating point with
 * Gram–Schmidt recomputed after each change.
 */
export function lll(basis: ReadonlyArray<readonly number[]>, delta = 0.75): number[][] {
  if (!(delta > 0.25 && delta < 1)) throw new RangeError('delta must lie in (0.25, 1)');
  const b: number[][] = basis.map((row) => [...row]);
  const n = b.length;
  if (n === 0) return [];
  const dim = b[0].length;
  if (b.some((row) => row.length !== dim))
    throw new RangeError('basis vectors must have equal length');

  const dot = (x: readonly number[], y: readonly number[]): number => {
    let s = 0;
    for (let i = 0; i < x.length; i++) s += x[i] * y[i];
    return s;
  };

  // Gram–Schmidt: returns mu (lower-triangular) and squared norms B*.
  const gramSchmidt = (): { mu: number[][]; bStar: number[][]; norm2: number[] } => {
    const bStar: number[][] = [];
    const mu: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const norm2: number[] = [];
    for (let i = 0; i < n; i++) {
      const v = [...b[i]];
      for (let j = 0; j < i; j++) {
        mu[i][j] = dot(b[i], bStar[j]) / norm2[j];
        for (let c = 0; c < dim; c++) v[c] -= mu[i][j] * bStar[j][c];
      }
      bStar.push(v);
      norm2.push(dot(v, v));
    }
    return { mu, bStar, norm2 };
  };

  let k = 1;
  while (k < n) {
    let gs = gramSchmidt();
    for (let j = k - 1; j >= 0; j--) {
      const mu0 = gs.mu[k][j];
      // Ties (|mu| = 1/2) round toward zero; any integer q with |mu - q| <= 1/2 keeps the LLL size bound.
      const q = Math.sign(mu0) * Math.ceil(Math.abs(mu0) - 0.5);
      if (q !== 0) {
        for (let c = 0; c < dim; c++) b[k][c] -= q * b[j][c];
        gs = gramSchmidt();
      }
    }
    if (gs.norm2[k] === 0) throw new RangeError('basis vectors are linearly dependent');
    const mu = gs.mu[k][k - 1];
    if (gs.norm2[k] >= (delta - mu * mu) * gs.norm2[k - 1]) {
      k++;
    } else {
      [b[k], b[k - 1]] = [b[k - 1], b[k]];
      k = Math.max(1, k - 1);
    }
  }
  return b;
}
