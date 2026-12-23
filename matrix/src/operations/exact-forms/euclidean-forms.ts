/**
 * Hermite and Smith normal forms over a Euclidean ring (#1704).
 *
 * One elimination serves the integers (`HermiteReduce`, `SmithReduce`) and the polynomials with
 * rational coefficients (`PolynomialHermiteReduce`, `PolynomialSmithReduce`,
 * `FrobeniusDecomposition`). Every step is a unimodular row or column operation, so the
 * transformation matrices are exact.
 *
 * @packageDocumentation
 */

/** The operations of a Euclidean ring that the normal forms need. */
export interface EuclideanRing<T> {
  /** The additive identity. */
  readonly zero: T;
  /** The multiplicative identity. */
  readonly one: T;
  /** Test for the additive identity. */
  isZero(a: T): boolean;
  /** `a - q * b`. */
  subMul(a: T, q: T, b: T): T;
  /** The quotient whose remainder is canonical: smaller than `b`, and unique for a canonical `b`. */
  quotient(a: T, b: T): T;
  /** Whether the Euclidean size of `a` is below that of `b` (both not zero). */
  smaller(a: T, b: T): boolean;
  /** The unit `u` that makes `u * a` canonical (a positive integer, a monic polynomial). */
  normalizingUnit(a: T): T;
  /** The product `a * b`. */
  mul(a: T, b: T): T;
}

/** An `n × n` identity matrix over the ring. */
export function ringIdentity<T>(ring: EuclideanRing<T>, n: number): T[][] {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? ring.one : ring.zero))
  );
}

/** `row_i -= q * row_j` */
function subtractRow<T>(ring: EuclideanRing<T>, M: T[][], i: number, j: number, q: T): void {
  M[i] = M[i].map((x, c) => ring.subMul(x, q, M[j][c]));
}

/** `column_i -= q * column_j` */
function subtractColumn<T>(ring: EuclideanRing<T>, M: T[][], i: number, j: number, q: T): void {
  for (const row of M) row[i] = ring.subMul(row[i], q, row[j]);
}

function swapRows<T>(M: T[][], i: number, j: number): void {
  if (i !== j) [M[i], M[j]] = [M[j], M[i]];
}

function swapColumns<T>(M: T[][], i: number, j: number): void {
  if (i !== j) for (const row of M) [row[i], row[j]] = [row[j], row[i]];
}

/** Hermite form `H = U * A` with the unimodular `U`. */
export interface HermiteFactors<T> {
  /** Unimodular `m × m` transformation. */
  U: T[][];
  /** Row echelon form with canonical pivots and reduced entries above them. */
  H: T[][];
}

/**
 * The row-style Hermite normal form: `U * A = H`, with `H` in row echelon form, each pivot
 * canonical, and each entry above a pivot reduced modulo that pivot. `H` is unique.
 */
export function hermiteForm<T>(
  ring: EuclideanRing<T>,
  A: readonly (readonly T[])[]
): HermiteFactors<T> {
  const H = A.map((row) => row.slice());
  const m = H.length;
  const n = m === 0 ? 0 : H[0].length;
  const U = ringIdentity(ring, m);
  let r = 0;
  for (let c = 0; c < n && r < m; c++) {
    // Euclid's algorithm on column c, among the rows r to m - 1.
    for (;;) {
      let best = -1;
      let nonzero = 0;
      for (let i = r; i < m; i++) {
        if (ring.isZero(H[i][c])) continue;
        nonzero++;
        if (best < 0 || ring.smaller(H[i][c], H[best][c])) best = i;
      }
      if (best < 0) break;
      swapRows(H, r, best);
      swapRows(U, r, best);
      if (nonzero === 1) break;
      for (let i = r + 1; i < m; i++) {
        if (ring.isZero(H[i][c])) continue;
        const q = ring.quotient(H[i][c], H[r][c]);
        subtractRow(ring, H, i, r, q);
        subtractRow(ring, U, i, r, q);
      }
    }
    if (ring.isZero(H[r][c])) continue;
    const unit = ring.normalizingUnit(H[r][c]);
    H[r] = H[r].map((x) => ring.mul(unit, x));
    U[r] = U[r].map((x) => ring.mul(unit, x));
    for (let i = 0; i < r; i++) {
      if (ring.isZero(H[i][c])) continue;
      const q = ring.quotient(H[i][c], H[r][c]);
      if (ring.isZero(q)) continue;
      subtractRow(ring, H, i, r, q);
      subtractRow(ring, U, i, r, q);
    }
    r++;
  }
  return { U, H };
}

/** Smith form `S = U * A * V` with unimodular `U` and `V`. */
export interface SmithFactors<T> {
  /** Unimodular `m × m` row transformation. */
  U: T[][];
  /** Diagonal form; each diagonal entry is canonical and divides the next. */
  S: T[][];
  /** Unimodular `n × n` column transformation. */
  V: T[][];
}

/**
 * The Smith normal form: `U * A * V = S`, with `S` diagonal and each diagonal entry dividing the
 * next. `S` is unique.
 */
export function smithForm<T>(
  ring: EuclideanRing<T>,
  A: readonly (readonly T[])[]
): SmithFactors<T> {
  const S = A.map((row) => row.slice());
  const m = S.length;
  const n = m === 0 ? 0 : S[0].length;
  const U = ringIdentity(ring, m);
  const V = ringIdentity(ring, n);

  const swapR = (i: number, j: number): void => {
    swapRows(S, i, j);
    swapRows(U, i, j);
  };
  const swapC = (i: number, j: number): void => {
    swapColumns(S, i, j);
    swapColumns(V, i, j);
  };
  const minusOne = ring.subMul(ring.zero, ring.one, ring.one);
  const subR = (i: number, j: number, q: T): void => {
    subtractRow(ring, S, i, j, q);
    subtractRow(ring, U, i, j, q);
  };
  const subC = (i: number, j: number, q: T): void => {
    subtractColumn(ring, S, i, j, q);
    subtractColumn(ring, V, i, j, q);
  };

  const steps = Math.min(m, n);
  for (let t = 0; t < steps; t++) {
    for (;;) {
      // Bring the smallest entry of the rest to (t, t).
      let bi = -1;
      let bj = -1;
      for (let i = t; i < m; i++) {
        for (let j = t; j < n; j++) {
          if (ring.isZero(S[i][j])) continue;
          if (bi < 0 || ring.smaller(S[i][j], S[bi][bj])) {
            bi = i;
            bj = j;
          }
        }
      }
      if (bi < 0) return { U, S, V };
      swapR(t, bi);
      swapC(t, bj);
      const p = S[t][t];
      let clean = true;
      for (let i = t + 1; i < m; i++) {
        if (ring.isZero(S[i][t])) continue;
        subR(i, t, ring.quotient(S[i][t], p));
        if (!ring.isZero(S[i][t])) clean = false;
      }
      for (let j = t + 1; j < n; j++) {
        if (ring.isZero(S[t][j])) continue;
        subC(j, t, ring.quotient(S[t][j], p));
        if (!ring.isZero(S[t][j])) clean = false;
      }
      if (!clean) continue;
      // The pivot must divide every other entry. If it does not, add that row to row t.
      let offending = -1;
      for (let i = t + 1; i < m && offending < 0; i++) {
        for (let j = t + 1; j < n; j++) {
          if (ring.isZero(S[i][j])) continue;
          const rest = ring.subMul(S[i][j], ring.quotient(S[i][j], p), p);
          if (!ring.isZero(rest)) {
            offending = i;
            break;
          }
        }
      }
      if (offending < 0) break;
      subR(t, offending, minusOne);
      for (let j = t + 1; j < n; j++) {
        if (!ring.isZero(S[t][j])) subC(j, t, ring.quotient(S[t][j], p));
      }
    }
    const unit = ring.normalizingUnit(S[t][t]);
    S[t] = S[t].map((x) => ring.mul(unit, x));
    U[t] = U[t].map((x) => ring.mul(unit, x));
  }
  return { U, S, V };
}

/** The ring of the integers, as bigints. Canonical means positive; remainders are not negative. */
export const INTEGER_RING: EuclideanRing<bigint> = {
  zero: 0n,
  one: 1n,
  isZero: (a) => a === 0n,
  subMul: (a, q, b) => a - q * b,
  quotient: (a, b) => {
    const size = b < 0n ? -b : b;
    let r = a % size;
    if (r < 0n) r += size;
    return (a - r) / b;
  },
  smaller: (a, b) => (a < 0n ? -a : a) < (b < 0n ? -b : b),
  normalizingUnit: (a) => (a < 0n ? -1n : 1n),
  mul: (a, b) => a * b,
};
