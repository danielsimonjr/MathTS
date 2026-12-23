/**
 * Convex cone blocks for the homogeneous interior-point solver in `conic-solver.ts`.
 *
 * Symmetric cones (non-negative orthant, second-order cone, positive semidefinite cone) use
 * the Nesterov-Todd scaling. The exponential and power cones use the dual scaling
 * `H = mu * Hessian(f*)(z)`, where `f*` is the logarithmically homogeneous barrier of the
 * dual cone.
 *
 * @packageDocumentation
 */

import { factorDenseLu, solveDenseLu } from './dense-lu.js';

/**
 * One factor of a product cone. The vector `s` of the block satisfies:
 * - `zero`: `s = 0`;
 * - `nonneg`: `s ≥ 0`;
 * - `soc`: `s[0] ≥ ‖s[1..]‖₂`;
 * - `psd`: the symmetric matrix with scaled lower triangle `s` ({@link symmetricToVector}) is
 *   positive semidefinite;
 * - `exp`: `s[1] > 0` and `s[1]·exp(s[0]/s[1]) ≤ s[2]` (and the closure);
 * - `pow`: `s[0]^alpha · s[1]^(1 - alpha) ≥ |s[2]|`, `s[0], s[1] ≥ 0`.
 */
export type ConeBlock =
  | { readonly kind: 'zero' | 'nonneg' | 'soc'; readonly dim: number }
  | { readonly kind: 'psd'; readonly order: number }
  | { readonly kind: 'exp' }
  | { readonly kind: 'pow'; readonly alpha: number };

/** Number of rows that a cone block takes. */
export function coneBlockSize(cone: ConeBlock): number {
  if (cone.kind === 'psd') return (cone.order * (cone.order + 1)) / 2;
  if (cone.kind === 'exp' || cone.kind === 'pow') return 3;
  return cone.dim;
}

/**
 * Lower triangle of a symmetric matrix, column by column, with off-diagonal entries times
 * `√2`, so that the dot product of two vectors equals the trace product of the matrices.
 */
export function symmetricToVector(M: readonly ArrayLike<number>[]): number[] {
  const out: number[] = [];
  for (let j = 0; j < M.length; j++) {
    for (let i = j; i < M.length; i++) {
      out.push(i === j ? M[i][j] : (Math.SQRT2 * (M[i][j] + M[j][i])) / 2);
    }
  }
  return out;
}

/** Inverse of {@link symmetricToVector}. */
export function vectorToSymmetric(v: ArrayLike<number>, order: number): number[][] {
  const M = Array.from({ length: order }, () => new Array<number>(order).fill(0));
  let k = 0;
  for (let j = 0; j < order; j++) {
    for (let i = j; i < order; i++) {
      const e = i === j ? v[k] : v[k] / Math.SQRT2;
      M[i][j] = e;
      M[j][i] = e;
      k++;
    }
  }
  return M;
}

/** Scaling state and step operations of one cone block. */
export interface ConeKernel {
  /** Rows of the block. */
  readonly size: number;
  /** Barrier degree; the complementarity measure divides by the sum of degrees. */
  readonly degree: number;
  /** Whether the block is an exponential or power cone. */
  readonly nonsymmetric: boolean;
  /** An interior point used for both `s` and `z` at the start. */
  initial(): number[];
  /** Recompute the scaling at `(s, z)`; false when a point left the interior. */
  update(s: ArrayLike<number>, z: ArrayLike<number>, mu: number): boolean;
  /** The block `WᵀW` of the KKT matrix. */
  hessian(): number[][];
  /** Right-hand side term of the corrected step, `Wᵀ(λ \ d_s)`. */
  corrected(
    s: ArrayLike<number>,
    ds: ArrayLike<number>,
    dz: ArrayLike<number>,
    sigmaMu: number
  ): number[];
  /** Largest step in `[0, limit]` that keeps `s + a ds` and `z + a dz` in their cones. */
  maxStep(
    s: ArrayLike<number>,
    ds: ArrayLike<number>,
    z: ArrayLike<number>,
    dz: ArrayLike<number>,
    limit: number
  ): number;
}

const matMul = (A: readonly number[][], B: readonly number[][]): number[][] =>
  A.map((row) => B[0].map((_, j) => row.reduce((s, v, k) => s + v * B[k][j], 0)));
const transposeRows = (A: readonly number[][]): number[][] =>
  A[0].map((_, j) => A.map((r) => r[j]));

function choleskyRows(A: readonly number[][]): number[][] | null {
  const n = A.length;
  const L = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > 0) || !Number.isFinite(s)) return null;
        L[i][i] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

/** Inverse of a lower triangular matrix. */
function invertLower(L: readonly number[][]): number[][] {
  const n = L.length;
  const X = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let c = 0; c < n; c++) {
    for (let i = c; i < n; i++) {
      let s = i === c ? 1 : 0;
      for (let k = c; k < i; k++) s -= L[i][k] * X[k][c];
      X[i][c] = s / L[i][i];
    }
  }
  return X;
}

/** One-sided Jacobi: `M V = U diag(sigma)` with orthogonal `V`. Returns `V` and `sigma`. */
function rightSingular(M: readonly number[][]): { V: number[][]; sigma: number[] } {
  const n = M.length;
  const A = transposeRows(M); // columns of M as rows
  const V = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  ); // columns of V as rows
  for (let sweep = 0; sweep < 60; sweep++) {
    let rotated = false;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        let a = 0;
        let b = 0;
        let g = 0;
        for (let k = 0; k < n; k++) {
          a += A[p][k] * A[p][k];
          b += A[q][k] * A[q][k];
          g += A[p][k] * A[q][k];
        }
        if (Math.abs(g) <= 1e-16 * Math.sqrt(a * b)) continue;
        rotated = true;
        const zeta = (b - a) / (2 * g);
        const t = (zeta >= 0 ? 1 : -1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (const X of [A, V]) {
          for (let k = 0; k < n; k++) {
            const xp = X[p][k];
            const xq = X[q][k];
            X[p][k] = c * xp - s * xq;
            X[q][k] = s * xp + c * xq;
          }
        }
      }
    }
    if (!rotated) break;
  }
  return { V: transposeRows(V), sigma: A.map((row) => Math.hypot(...row)) };
}

/**
 * Smallest eigenvalue of a symmetric matrix by the cyclic Jacobi method.
 *
 * @param S - Symmetric matrix (not changed).
 * @returns Its smallest eigenvalue, or `Infinity` for an empty matrix.
 */
export function smallestEigenvalue(S: readonly (readonly number[])[]): number {
  const n = S.length;
  const A = S.map((r) => r.slice());
  let scale = 0;
  for (const r of A) for (const v of r) scale = Math.max(scale, Math.abs(v));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const g = A[p][q];
        off = Math.max(off, Math.abs(g));
        if (Math.abs(g) <= 1e-17 * scale) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * g);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(1 + theta * theta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (let k = 0; k < n; k++) {
          const x = A[k][p];
          const y = A[k][q];
          A[k][p] = c * x - s * y;
          A[k][q] = s * x + c * y;
        }
        for (let k = 0; k < n; k++) {
          const x = A[p][k];
          const y = A[q][k];
          A[p][k] = c * x - s * y;
          A[q][k] = s * x + c * y;
        }
      }
    }
    if (off <= 1e-16 * scale) break;
  }
  let min = Infinity;
  for (let i = 0; i < n; i++) min = Math.min(min, A[i][i]);
  return min;
}

function linearStep(v: ArrayLike<number>, dv: ArrayLike<number>, limit: number): number {
  let a = limit;
  for (let i = 0; i < v.length; i++) if (dv[i] < 0) a = Math.min(a, -v[i] / dv[i]);
  return a;
}

function nonnegKernel(size: number, equality: boolean): ConeKernel {
  let w2: number[] = new Array<number>(size).fill(0);
  let zz: number[] = [];
  return {
    size,
    degree: equality ? 0 : size,
    nonsymmetric: false,
    initial: () => new Array<number>(size).fill(equality ? 0 : 1),
    update(s, z) {
      if (equality) return true;
      zz = Array.from(z);
      w2 = zz.map((v, i) => s[i] / v);
      return zz.every((v, i) => v > 0 && s[i] > 0);
    },
    hessian: () => w2.map((v, i) => w2.map((_, j) => (i === j ? v : 0))),
    corrected: (s, ds, dz, sigmaMu) =>
      equality
        ? new Array<number>(size).fill(0)
        : zz.map((v, i) => s[i] + (ds[i] * dz[i] - sigmaMu) / v),
    maxStep: (s, ds, z, dz, limit) =>
      equality ? limit : linearStep(z, dz, linearStep(s, ds, limit)),
  };
}

function tailNorm(v: ArrayLike<number>): number {
  let big = 0;
  for (let i = 1; i < v.length; i++) big = Math.max(big, Math.abs(v[i]));
  if (big === 0) return 0;
  let s = 0;
  for (let i = 1; i < v.length; i++) s += (v[i] / big) ** 2;
  return big * Math.sqrt(s);
}

function socStep(v: ArrayLike<number>, d: ArrayLike<number>, limit: number): number {
  // First positive root of (v0 + a d0)² - ‖v1 + a d1‖² = 0, or of v0 + a d0 = 0.
  let a = d[0] * d[0];
  let b = v[0] * d[0];
  for (let i = 1; i < v.length; i++) {
    a -= d[i] * d[i];
    b -= v[i] * d[i];
  }
  const nv = tailNorm(v);
  const c = (v[0] - nv) * (v[0] + nv);
  let step = d[0] < 0 ? Math.min(limit, -v[0] / d[0]) : limit;
  const disc = b * b - a * c;
  if (disc < 0) return step;
  const q = -(b + (b >= 0 ? Math.sqrt(disc) : -Math.sqrt(disc)));
  for (const root of [a !== 0 ? q / a : Infinity, q !== 0 ? c / q : Infinity]) {
    if (root > 0 && root < step) step = root;
  }
  return step;
}

function socKernel(size: number): ConeKernel {
  let w: number[] = [];
  let eta = 1;
  let lambda: number[] = [];
  const applyW = (v: ArrayLike<number>, inverse: boolean): number[] => {
    const sg = inverse ? -1 : 1;
    let dot = 0;
    for (let i = 1; i < size; i++) dot += w[i] * v[i];
    const f = dot / (1 + w[0]) + sg * v[0];
    const scale = inverse ? 1 / eta : eta;
    return Array.from(v, (vi, i) =>
      i === 0 ? scale * (w[0] * v[0] + sg * dot) : scale * (vi + f * w[i])
    );
  };
  return {
    size,
    degree: 1,
    nonsymmetric: false,
    initial: () => Array.from({ length: size }, (_, i) => (i === 0 ? 1 : 0)),
    update(s, z) {
      const ns = tailNorm(s);
      const nz = tailNorm(z);
      const sj = (s[0] - ns) * (s[0] + ns);
      const zj = (z[0] - nz) * (z[0] + nz);
      if (!(sj > 0) || !(zj > 0) || s[0] <= 0 || z[0] <= 0) return false;
      const rs = Math.sqrt(sj);
      const rz = Math.sqrt(zj);
      let dot = 0;
      for (let i = 0; i < size; i++) dot += (s[i] / rs) * (z[i] / rz);
      const gamma = Math.sqrt((1 + dot) / 2);
      w = Array.from(s, (si, i) => (si / rs + ((i === 0 ? 1 : -1) * z[i]) / rz) / (2 * gamma));
      // Restore w0² - ‖w1‖² = 1 against rounding.
      w[0] = Math.sqrt(1 + tailNorm(w) ** 2);
      eta = Math.sqrt(rs / rz);
      lambda = applyW(z, false);
      return Number.isFinite(eta);
    },
    hessian: () =>
      w.map((wi, i) =>
        w.map((wj, j) => eta * eta * (2 * wi * wj - (i === j ? (i === 0 ? 1 : -1) : 0)))
      ),
    corrected(s, ds, dz, sigmaMu) {
      const a = applyW(ds, true);
      const b = applyW(dz, false);
      const p = new Array<number>(size);
      p[0] = a.reduce((t, v, i) => t + v * b[i], 0) - sigmaMu;
      for (let i = 1; i < size; i++) p[i] = a[0] * b[i] + b[0] * a[i];
      const nl = tailNorm(lambda);
      let dot = 0;
      for (let i = 1; i < size; i++) dot += lambda[i] * p[i];
      const q = new Array<number>(size);
      q[0] = (lambda[0] * p[0] - dot) / ((lambda[0] - nl) * (lambda[0] + nl));
      for (let i = 1; i < size; i++) q[i] = (p[i] - q[0] * lambda[i]) / lambda[0];
      return applyW(q, false).map((v, i) => v + s[i]);
    },
    maxStep: (s, ds, z, dz, limit) => socStep(z, dz, socStep(s, ds, limit)),
  };
}

function psdKernel(order: number): ConeKernel {
  const size = (order * (order + 1)) / 2;
  let R: number[][] = [];
  let Rinv: number[][] = [];
  let lambda: number[] = [];
  let lsInv: number[][] = [];
  let lzInv: number[][] = [];
  const congruence = (M: readonly number[][], X: readonly number[][]): number[][] =>
    matMul(matMul(M, X), transposeRows(M));
  const stepIn = (Linv: number[][], d: ArrayLike<number>, limit: number): number => {
    const min = smallestEigenvalue(congruence(Linv, vectorToSymmetric(d, order)));
    return min < 0 ? Math.min(limit, -1 / min) : limit;
  };
  return {
    size,
    degree: order,
    nonsymmetric: false,
    initial: () =>
      symmetricToVector(
        Array.from({ length: order }, (_, i) =>
          Array.from({ length: order }, (_, j) => (i === j ? 1 : 0))
        )
      ),
    update(s, z) {
      const Ls = choleskyRows(vectorToSymmetric(s, order));
      const Lz = choleskyRows(vectorToSymmetric(z, order));
      if (!Ls || !Lz) return false;
      lsInv = invertLower(Ls);
      lzInv = invertLower(Lz);
      const { V, sigma } = rightSingular(matMul(transposeRows(Lz), Ls));
      if (!sigma.every((v) => v > 0 && Number.isFinite(v))) return false;
      lambda = sigma;
      R = matMul(Ls, V).map((row) => row.map((v, j) => v / Math.sqrt(sigma[j])));
      Rinv = matMul(transposeRows(V), lsInv).map((row, i) =>
        row.map((v) => v * Math.sqrt(sigma[i]))
      );
      return true;
    },
    hessian() {
      const G = matMul(R, transposeRows(R));
      const H: number[][] = [];
      for (let k = 0; k < size; k++) {
        const e = new Array<number>(size).fill(0);
        e[k] = 1;
        H.push(symmetricToVector(matMul(matMul(G, vectorToSymmetric(e, order)), G)));
      }
      return H;
    },
    corrected(s, ds, dz, sigmaMu) {
      const A = congruence(Rinv, vectorToSymmetric(ds, order));
      const B = congruence(transposeRows(R), vectorToSymmetric(dz, order));
      const AB = matMul(A, B);
      const Q = AB.map((row, i) =>
        row.map((v, j) => {
          const p = 0.5 * (v + AB[j][i]) - (i === j ? sigmaMu : 0);
          return (2 * p) / (lambda[i] + lambda[j]);
        })
      );
      const back = symmetricToVector(congruence(R, Q));
      return back.map((v, i) => v + s[i]);
    },
    maxStep: (_s, ds, _z, dz, limit) => stepIn(lzInv, dz, stepIn(lsInv, ds, limit)),
  };
}

/** Value, gradient and Hessian of the dual barrier; `null` outside the open dual cone. */
type DualBarrier = (z: ArrayLike<number>) => { g: number[]; H: number[][] } | null;

function expDualBarrier(z: ArrayLike<number>): { g: number[]; H: number[][] } | null {
  // f*(u,v,w) = -log(v - u - u log(-w/u)) - log(-u) - log(w), u < 0 < w.
  const [u, v, w] = [z[0], z[1], z[2]];
  if (!(u < 0) || !(w > 0)) return null;
  const l = Math.log(-w / u);
  const r = v - u - u * l;
  if (!(r > 0)) return null;
  const dr = [-l, 1, -u / w];
  const d2 = [
    [1 / u, 0, -1 / w],
    [0, 0, 0],
    [-1 / w, 0, u / (w * w)],
  ];
  const g = [-dr[0] / r - 1 / u, -dr[1] / r, -dr[2] / r - 1 / w];
  const H = d2.map((row, i) => row.map((e, j) => (dr[i] * dr[j]) / (r * r) - e / r));
  H[0][0] += 1 / (u * u);
  H[2][2] += 1 / (w * w);
  return { g, H };
}

function expPrimalInterior(s: ArrayLike<number>): boolean {
  return s[1] > 0 && s[2] > 0 && s[1] * Math.log(s[2] / s[1]) - s[0] > 0;
}

function powDualBarrier(alpha: number): DualBarrier {
  return (z) => {
    // f* = -log((u/α)^{2α} (v/(1-α))^{2(1-α)} - w²) - (1-α) log u - α log v.
    const [u, v, w] = [z[0], z[1], z[2]];
    if (!(u > 0) || !(v > 0)) return null;
    const beta = 1 - alpha;
    const phi = Math.exp(2 * alpha * Math.log(u / alpha) + 2 * beta * Math.log(v / beta));
    const psi = phi - w * w;
    if (!(psi > 0)) return null;
    const dp = [(2 * alpha * phi) / u, (2 * beta * phi) / v, -2 * w];
    const cross = (4 * alpha * beta * phi) / (u * v);
    const d2 = [
      [(2 * alpha * (2 * alpha - 1) * phi) / (u * u), cross, 0],
      [cross, (2 * beta * (2 * beta - 1) * phi) / (v * v), 0],
      [0, 0, -2],
    ];
    const g = dp.map((e) => -e / psi);
    g[0] -= beta / u;
    g[1] -= alpha / v;
    const H = d2.map((row, i) => row.map((e, j) => (dp[i] * dp[j]) / (psi * psi) - e / psi));
    H[0][0] += beta / (u * u);
    H[1][1] += alpha / (v * v);
    return { g, H };
  };
}

function powPrimalInterior(alpha: number): (s: ArrayLike<number>) => boolean {
  return (s) =>
    s[0] > 0 &&
    s[1] > 0 &&
    alpha * Math.log(s[0]) + (1 - alpha) * Math.log(s[1]) > Math.log(Math.abs(s[2]));
}

function nonsymmetricKernel(
  start: number[],
  barrier: DualBarrier,
  interior: (s: ArrayLike<number>) => boolean
): ConeKernel {
  let H: number[][] = [];
  let grad: number[] = [];
  return {
    size: 3,
    degree: 3,
    nonsymmetric: true,
    initial: () => start.slice(),
    update(s, z, mu) {
      const b = barrier(z);
      if (!b || !interior(s)) return false;
      grad = b.g;
      H = b.H.map((row) => row.map((v) => v * mu));
      return true;
    },
    hessian: () => H.map((row) => row.slice()),
    corrected: (s, _ds, _dz, sigmaMu) => grad.map((g, i) => s[i] + sigmaMu * g),
    maxStep(s, ds, z, dz, limit) {
      let a = limit;
      for (let k = 0; k < 200; k++) {
        const sn = [0, 1, 2].map((i) => s[i] + a * ds[i]);
        const zn = [0, 1, 2].map((i) => z[i] + a * dz[i]);
        const b = interior(sn) ? barrier(zn) : null;
        if (b) {
          // Stay near the central path: ‖s/mu + g*(z)‖ in the inverse Hessian norm.
          const mu = (sn[0] * zn[0] + sn[1] * zn[1] + sn[2] * zn[2]) / 3;
          if (mu > 0) {
            const e = b.g.map((g, i) => sn[i] / mu + g);
            const f = factorDenseLu(b.H);
            const h = f ? solveDenseLu(f, e) : null;
            if (h && e[0] * h[0] + e[1] * h[1] + e[2] * h[2] < 0.98) return a;
          }
        }
        a *= 0.8;
      }
      return 0;
    },
  };
}

/** Create the scaling kernel of a cone block. */
export function coneKernel(cone: ConeBlock): ConeKernel {
  switch (cone.kind) {
    case 'zero':
      return nonnegKernel(cone.dim, true);
    case 'nonneg':
      return nonnegKernel(cone.dim, false);
    case 'soc':
      return cone.dim === 1 ? nonnegKernel(1, false) : socKernel(cone.dim);
    case 'psd':
      return cone.order === 1 ? nonnegKernel(1, false) : psdKernel(cone.order);
    case 'exp':
      // The point with s = z = -∇f*(z).
      return nonsymmetricKernel(
        [-1.051383945322714, 0.55640961946937, 1.258967884768947],
        expDualBarrier,
        expPrimalInterior
      );
    case 'pow':
      return nonsymmetricKernel(
        [Math.sqrt(1 + cone.alpha), Math.sqrt(2 - cone.alpha), 0],
        powDualBarrier(cone.alpha),
        powPrimalInterior(cone.alpha)
      );
  }
}
