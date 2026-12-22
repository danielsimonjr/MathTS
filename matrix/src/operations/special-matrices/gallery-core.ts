/**
 * First half of MATLAB `gallery` test matrices (#1705):
 * numeric `gallery(3)`, `gallery(5)` and named families `'cauchy'` through `'lauchli'`.
 *
 * @packageDocumentation
 */

import { mulberry32 } from '@danielsimonjr/mathts-core';
import {
  assertFiniteInt,
  requireFiniteNumber,
  assertMatrixElements,
  requireNonNegInt,
  assertPosInt,
  eye2D,
  isAllFiniteMatrix,
  normalSamples,
  parseMatrix,
  parseRealVector,
  type ComplexOrRealMatrixInput,
  typeNameOf,
  zeros2D,
} from './matrix-input.js';

/** Machine epsilon for IEEE 754 float64 (`2^-52`). */
export const EPS = 2.220446049250313e-16;

/** Exact MATLAB `gallery(3)` 3×3 matrix (eigenvalues 1, 2, 3). */
export function gallery3(): number[][] {
  return [
    [-149, -50, -154],
    [537, 180, 546],
    [-27, -9, -25],
  ];
}

/** Exact MATLAB `gallery(5)` 5×5 nilpotent matrix (single eigenvalue 0). */
export function gallery5(): number[][] {
  return [
    [-9, 11, -21, 63, -252],
    [70, -69, 141, -421, 1684],
    [-575, 575, -1149, 3451, -13801],
    [3891, -3891, 7782, -23345, 93365],
    [1024, -1024, 2048, -6144, 24572],
  ];
}

/** Parse either a positive integer `n` (yielding `[1, 2, ..., n]`) or a finite real vector. */
function parseIndexOrVector(fn: string, param: string, input: unknown): number[] {
  if (typeof input === 'number') {
    const n = requireNonNegInt(fn, param, input);
    return Array.from({ length: n }, (_, i) => i + 1);
  }
  return parseRealVector(fn, input, { requireFinite: true });
}

/** Parse `[m, n]` dimensions or a single non-negative integer `n` (meaning `n × n`). */
export function parseMatrixShapeArg(fn: string, arg: unknown): [number, number] {
  if (typeof arg === 'number') {
    const n = requireNonNegInt(fn, 'n', arg);
    return [n, n];
  }
  if (Array.isArray(arg)) {
    if (arg.length === 1) {
      const n = requireNonNegInt(fn, 'n', arg[0]);
      return [n, n];
    }
    if (arg.length === 2) {
      const m = requireNonNegInt(fn, 'm', arg[0]);
      const n = requireNonNegInt(fn, 'n', arg[1]);
      return [m, n];
    }
    throw new RangeError(`${fn}: dimension array must have length 1 or 2, got ${arg.length}`);
  }
  throw new TypeError(`${fn}: expected an integer or [m, n] shape, got ${typeNameOf(arg)}`);
}

/** `gallery('cauchy', x, y?)`: Cauchy matrix `C[i][j] = 1 / (x[i] + y[j])`. */
export function galleryCauchy(x: unknown, y?: unknown): number[][] {
  const xv = parseIndexOrVector("gallery('cauchy')", 'x', x);
  const yv = y === undefined ? xv : parseIndexOrVector("gallery('cauchy')", 'y', y);
  if (xv.length !== yv.length) {
    throw new RangeError(
      `gallery('cauchy'): x and y must have equal length (got ${xv.length} and ${yv.length})`
    );
  }
  const n = xv.length;
  assertMatrixElements("gallery('cauchy')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const denom = xv[i] + yv[j];
      if (denom === 0) {
        throw new RangeError(`gallery('cauchy'): zero denominator x[${i}] + y[${j}] = 0`);
      }
      out[i][j] = 1 / denom;
    }
  }
  return out;
}

/** `gallery('chebspec', n, k=0)`: Chebyshev spectral differentiation matrix. */
export function galleryChebspec(nArg: unknown, kArg: unknown = 0): number[][] {
  const n = assertPosInt("gallery('chebspec')", 'n', nArg);
  const k = assertFiniteInt("gallery('chebspec')", 'k', kArg);
  if (k !== 0 && k !== 1) {
    throw new RangeError(`gallery('chebspec'): k must be 0 or 1, got ${k}`);
  }
  const m = k === 1 ? n + 1 : n;
  assertMatrixElements("gallery('chebspec')", m, m);
  if (m === 1) return [[0]];

  const p = m - 1;
  const x = Array.from({ length: m }, (_, j) => Math.cos((j * Math.PI) / p));
  const c = Array.from({ length: m }, (_, j) => (j === 0 || j === p ? 2 : 1));
  const full = zeros2D(m, m);
  for (let i = 0; i < m; i++) {
    let rowSum = 0;
    for (let j = 0; j < m; j++) {
      if (i !== j) {
        const sign = (i + j) % 2 === 0 ? 1 : -1;
        const val = ((c[i] / c[j]) * sign) / (x[i] - x[j]);
        full[i][j] = val;
        rowSum += val;
      }
    }
    full[i][i] = -rowSum;
  }
  if (k === 0) return full;
  return full.slice(1).map((row) => row.slice(1));
}

/** `gallery('chebvand', p)` or `gallery('chebvand', m, p)`: Chebyshev Vandermonde matrix. */
export function galleryChebvand(arg1: unknown, arg2?: unknown): number[][] {
  let m: number;
  let pts: number[];
  if (arg2 === undefined) {
    if (typeof arg1 === 'number') {
      const n = requireNonNegInt("gallery('chebvand')", 'n', arg1);
      m = n;
      pts = n <= 1 ? (n === 1 ? [0] : []) : Array.from({ length: n }, (_, j) => j / (n - 1));
    } else {
      pts = parseRealVector("gallery('chebvand')", arg1, { requireFinite: true });
      m = pts.length;
    }
  } else {
    m = requireNonNegInt("gallery('chebvand')", 'm', arg1);
    if (typeof arg2 === 'number') {
      const n = requireNonNegInt("gallery('chebvand')", 'n', arg2);
      pts = n <= 1 ? (n === 1 ? [0] : []) : Array.from({ length: n }, (_, j) => j / (n - 1));
    } else {
      pts = parseRealVector("gallery('chebvand')", arg2, { requireFinite: true });
    }
  }
  const n = pts.length;
  assertMatrixElements("gallery('chebvand')", m, n);
  if (m === 0 || n === 0) return zeros2D(m, n);

  const out = zeros2D(m, n);
  for (let j = 0; j < n; j++) {
    out[0][j] = 1;
    if (m > 1) out[1][j] = pts[j];
  }
  for (let i = 2; i < m; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = 2 * pts[j] * out[i - 1][j] - out[i - 2][j];
    }
  }
  return out;
}

/** `gallery('chow', n, alpha=1, delta=0)`: Singular lower Hessenberg Toeplitz matrix. */
export function galleryChow(
  nArg: unknown,
  alphaArg: unknown = 1,
  deltaArg: unknown = 0
): number[][] {
  const n = requireNonNegInt("gallery('chow')", 'n', nArg);
  const alpha = requireFiniteNumber("gallery('chow')", 'alpha', alphaArg);
  const delta = requireFiniteNumber("gallery('chow')", 'delta', deltaArg);
  assertMatrixElements("gallery('chow')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i >= j) {
        out[i][j] = Math.pow(alpha, i - j + 1);
      } else if (j === i + 1) {
        out[i][j] = 1;
      }
    }
    out[i][i] += delta;
  }
  return out;
}

/** `gallery('clement', n, k=0)`: Tridiagonal matrix with zero diagonal and known integer spectrum. */
export function galleryClement(nArg: unknown, kArg: unknown = 0): number[][] {
  const n = requireNonNegInt("gallery('clement')", 'n', nArg);
  const k = assertFiniteInt("gallery('clement')", 'k', kArg);
  if (k !== 0 && k !== 1) {
    throw new RangeError(`gallery('clement'): k must be 0 or 1, got ${k}`);
  }
  assertMatrixElements("gallery('clement')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n - 1; i++) {
    const sup = i + 1;
    const sub = n - 1 - i;
    if (k === 0) {
      out[i][i + 1] = sup;
      out[i + 1][i] = sub;
    } else {
      const s = Math.sqrt(sup * sub);
      out[i][i + 1] = s;
      out[i + 1][i] = s;
    }
  }
  return out;
}

/** `gallery('compan', c)`: Companion matrix of polynomial coefficients `c` (highest degree first). */
export function galleryCompan(cArg: unknown): number[][] {
  const c = parseRealVector("gallery('compan')", cArg, { requireFinite: true });
  if (c.length < 1) {
    throw new RangeError("gallery('compan'): polynomial coefficient vector must be non-empty");
  }
  if (c[0] === 0) {
    throw new RangeError("gallery('compan'): leading coefficient c[0] must be nonzero");
  }
  const n = c.length - 1;
  assertMatrixElements("gallery('compan')", n, n);
  if (n === 0) return [];
  const out = zeros2D(n, n);
  for (let j = 0; j < n; j++) {
    const val = -c[j + 1] / c[0];
    out[0][j] = val === 0 ? 0 : val;
  }
  for (let i = 1; i < n; i++) {
    out[i][i - 1] = 1;
  }
  return out;
}

/** `gallery('condex', n, k=4, theta=100)`: Counterexamples to condition number estimators. */
export function galleryCondex(
  nArg: unknown,
  kArg: unknown = 4,
  thetaArg: unknown = 100
): number[][] {
  const n = assertPosInt("gallery('condex')", 'n', nArg);
  const k = assertFiniteInt("gallery('condex')", 'k', kArg);
  const theta = requireFiniteNumber("gallery('condex')", 'theta', thetaArg);
  if (k < 1 || k > 4) {
    throw new RangeError(`gallery('condex'): k must be 1, 2, 3, or 4, got ${k}`);
  }
  assertMatrixElements("gallery('condex')", n, n);

  if (k === 1) {
    const base = [
      [1, -1, -2 * theta, 0],
      [0, 1, theta, -theta],
      [0, 1, 1 + theta, -(theta + 1)],
      [0, 0, 0, theta],
    ];
    const out = eye2D(n);
    const lim = Math.min(n, 4);
    for (let i = 0; i < lim; i++) {
      for (let j = 0; j < lim; j++) out[i][j] = base[i][j];
    }
    return out;
  }

  if (k === 2) {
    if (theta === 0) {
      throw new RangeError("gallery('condex'): theta must be nonzero for k = 2");
    }
    const base = [
      [1, 1 - 2 / (theta * theta), -2],
      [0, 1 / theta, -1 / theta],
      [0, 0, 1],
    ];
    const out = eye2D(n);
    const lim = Math.min(n, 3);
    for (let i = 0; i < lim; i++) {
      for (let j = 0; j < lim; j++) out[i][j] = base[i][j];
    }
    return out;
  }

  if (k === 3) {
    const out = eye2D(n);
    for (let i = 1; i < n; i++) {
      for (let j = 0; j < i; j++) out[i][j] = -1;
    }
    return out;
  }

  // k === 4: unimodular rank-1 perturbation counterexample (I + theta * u * v^T, v^T u = 0).
  const out = eye2D(n);
  if (n >= 2) {
    for (let j = 0; j < n; j++) {
      out[0][j] += theta;
      out[1][j] -= theta;
    }
  }
  return out;
}

/** `gallery('cycol', [m, n] | n, k?)`: Matrix whose columns repeat cyclically every `k` columns. */
export function galleryCycol(dimsArg: unknown, kArg?: unknown): number[][] {
  const [m, n] = parseMatrixShapeArg("gallery('cycol')", dimsArg);
  assertMatrixElements("gallery('cycol')", m, n);
  if (m === 0 || n === 0) return zeros2D(m, n);
  const k =
    kArg === undefined
      ? Math.max(1, Math.round(n / 4))
      : assertPosInt("gallery('cycol')", 'k', kArg);

  const rng = mulberry32(0x1705c7c0 ^ (m * 31 + n * 131 + k * 977));
  const samples = normalSamples(rng, m * k);
  const out = zeros2D(m, n);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = samples[i * k + (j % k)];
    }
  }
  return out;
}

/** `gallery('dorr', n, theta=0.01)`: Diagonally dominant, ill-conditioned tridiagonal M-matrix. */
export function galleryDorr(nArg: unknown, thetaArg: unknown = 0.01): number[][] {
  const n = requireNonNegInt("gallery('dorr')", 'n', nArg);
  const theta = requireFiniteNumber("gallery('dorr')", 'theta', thetaArg);
  assertMatrixElements("gallery('dorr')", n, n);
  if (n === 0) return [];

  const h = 1 / (n + 1);
  const m = Math.floor((n + 1) / 2);
  const term = theta / (h * h);
  const out = zeros2D(n, n);

  for (let i = 1; i <= n; i++) {
    let ci: number;
    let ei: number;
    if (i <= m) {
      ci = -term;
      ei = -term - (0.5 - i * h) / h;
    } else {
      ci = -term + (0.5 - i * h) / h;
      ei = -term;
    }
    const di = -(ci + ei);
    out[i - 1][i - 1] = di;
    if (i > 1) out[i - 1][i - 2] = ci;
    if (i < n) out[i - 1][i] = ei;
  }
  return out;
}

/** `gallery('dramadah', n, k=1)`: 0-1 matrix with large determinant or Fibonacci inverse. */
export function galleryDramadah(nArg: unknown, kArg: unknown = 1): number[][] {
  const n = requireNonNegInt("gallery('dramadah')", 'n', nArg);
  const k = assertFiniteInt("gallery('dramadah')", 'k', kArg);
  if (k < 1 || k > 3) {
    throw new RangeError(`gallery('dramadah'): k must be 1, 2, or 3, got ${k}`);
  }
  assertMatrixElements("gallery('dramadah')", n, n);
  if (n === 0) return [];

  const col = new Array<number>(n).fill(0);
  const row = new Array<number>(n).fill(0);

  if (k === 1) {
    for (let i = 0; i < n; i++) {
      col[i] = i % 4 === 1 || i % 4 === 2 ? 0 : 1;
    }
    for (let j = 0; j < n; j++) {
      row[j] = j === 0 || j === 1 || j === 3 ? 1 : 0;
    }
  } else if (k === 2) {
    col[0] = 1;
    row[0] = 1;
    for (let j = 1; j < n; j++) {
      row[j] = j % 2;
    }
  } else {
    for (let i = 0; i < n; i++) {
      col[i] = 1 - (i % 2);
    }
    row[0] = 1;
    if (n > 1) row[1] = 1;
  }

  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = i >= j ? col[i - j] : row[j - i];
    }
  }
  return out;
}

/** `gallery('fiedler', c)`: Symmetric matrix with `A[i][j] = |c[i] - c[j]|`. */
export function galleryFiedler(cArg: unknown): number[][] {
  const c = parseIndexOrVector("gallery('fiedler')", 'c', cArg);
  const n = c.length;
  assertMatrixElements("gallery('fiedler')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = Math.abs(c[i] - c[j]);
    }
  }
  return out;
}

/** `gallery('forsythe', n, alpha=eps, lambda=0)`: Perturbed Jordan block. */
export function galleryForsythe(
  nArg: unknown,
  alphaArg: unknown = EPS,
  lambdaArg: unknown = 0
): number[][] {
  const n = requireNonNegInt("gallery('forsythe')", 'n', nArg);
  const alpha = requireFiniteNumber("gallery('forsythe')", 'alpha', alphaArg);
  const lambda = requireFiniteNumber("gallery('forsythe')", 'lambda', lambdaArg);
  assertMatrixElements("gallery('forsythe')", n, n);
  if (n === 0) return [];
  const out = galleryJordbloc(n, lambda);
  if (n === 1) {
    out[0][0] = lambda + alpha;
  } else {
    out[n - 1][0] = alpha;
  }
  return out;
}

/** `gallery('frank', n, k=0)`: Upper Hessenberg matrix with `det = 1` and reciprocal eigenvalues. */
export function galleryFrank(nArg: unknown, kArg: unknown = 0): number[][] {
  const n = requireNonNegInt("gallery('frank')", 'n', nArg);
  const k = assertFiniteInt("gallery('frank')", 'k', kArg);
  if (k !== 0 && k !== 1) {
    throw new RangeError(`gallery('frank'): k must be 0 or 1, got ${k}`);
  }
  assertMatrixElements("gallery('frank')", n, n);
  const f = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      f[i][j] = n - j;
    }
    if (i > 0) {
      f[i][i - 1] = n - i;
    }
  }
  if (k === 0) return f;
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = f[n - 1 - j][n - 1 - i];
    }
  }
  return out;
}

/** `gallery('gearmat', n, i=n, j=-n)`: Gear tridiagonal matrix with corner perturbations. */
export function galleryGearmat(nArg: unknown, iArg?: unknown, jArg?: unknown): number[][] {
  const n = assertPosInt("gallery('gearmat')", 'n', nArg);
  const iVal = iArg === undefined ? n : assertFiniteInt("gallery('gearmat')", 'i', iArg);
  const jVal = jArg === undefined ? -n : assertFiniteInt("gallery('gearmat')", 'j', jArg);
  if (iVal === 0 || Math.abs(iVal) > n) {
    throw new RangeError(`gallery('gearmat'): i must satisfy 1 <= |i| <= ${n}, got ${iVal}`);
  }
  if (jVal === 0 || Math.abs(jVal) > n) {
    throw new RangeError(`gallery('gearmat'): j must satisfy 1 <= |j| <= ${n}, got ${jVal}`);
  }
  assertMatrixElements("gallery('gearmat')", n, n);
  const out = zeros2D(n, n);
  for (let r = 0; r < n - 1; r++) {
    out[r][r + 1] = 1;
    out[r + 1][r] = 1;
  }
  out[0][Math.abs(iVal) - 1] = Math.sign(iVal);
  out[n - 1][n - Math.abs(jVal)] = Math.sign(jVal);
  return out;
}

/** `gallery('grcar', n, k=3)`: Toeplitz matrix with sensitive eigenvalues. */
export function galleryGrcar(nArg: unknown, kArg: unknown = 3): number[][] {
  const n = requireNonNegInt("gallery('grcar')", 'n', nArg);
  const k = requireNonNegInt("gallery('grcar')", 'k', kArg);
  assertMatrixElements("gallery('grcar')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i - j === 1) {
        out[i][j] = -1;
      } else if (j >= i && j - i <= k) {
        out[i][j] = 1;
      }
    }
  }
  return out;
}

/** `gallery('hanowa', n, d=-1)`: Even-order block matrix with eigenvalues `d ± k·i`. */
export function galleryHanowa(nArg: unknown, dArg: unknown = -1): number[][] {
  const n = requireNonNegInt("gallery('hanowa')", 'n', nArg);
  if (n % 2 !== 0) {
    throw new RangeError(`gallery('hanowa'): n must be an even integer, got ${n}`);
  }
  const d = requireFiniteNumber("gallery('hanowa')", 'd', dArg);
  assertMatrixElements("gallery('hanowa')", n, n);
  const m = n / 2;
  const out = zeros2D(n, n);
  for (let i = 0; i < m; i++) {
    out[i][i] = d;
    out[i + m][i + m] = d;
    out[i][i + m] = -(i + 1);
    out[i + m][i] = i + 1;
  }
  return out;
}

/** `gallery('hilb', n)`: Hilbert matrix `H[i][j] = 1 / (i + j + 1)`. */
export function galleryHilb(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('hilb')", 'n', nArg);
  assertMatrixElements("gallery('hilb')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = 1 / (i + j + 1);
    }
  }
  return out;
}

/** `gallery('invhess', x, y?)`: Matrix whose inverse is upper Hessenberg. */
export function galleryInvhess(xArg: unknown, yArg?: unknown): number[][] {
  const xv = parseIndexOrVector("gallery('invhess')", 'x', xArg);
  const n = xv.length;
  assertMatrixElements("gallery('invhess')", n, n);
  if (n === 0) return [];
  const yv =
    yArg === undefined
      ? xv.slice(0, Math.max(0, n - 1)).map((v) => (v === 0 ? 0 : -v))
      : parseRealVector("gallery('invhess')", yArg, { requireFinite: true });
  if (yv.length !== Math.max(0, n - 1)) {
    throw new RangeError(
      `gallery('invhess'): y must have length ${Math.max(0, n - 1)}, got ${yv.length}`
    );
  }
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = i >= j ? xv[j] : yv[i];
    }
  }
  return out;
}

/** `gallery('invol', n)`: Ill-conditioned involutory matrix (`A² = I`). */
export function galleryInvol(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('invol')", 'n', nArg);
  assertMatrixElements("gallery('invol')", n, n);
  if (n === 0) return [];
  const a = galleryHilb(n);
  let d = -n;
  for (let i = 0; i < n; i++) {
    a[i][0] *= d;
  }
  for (let i = 1; i < n; i++) {
    d = (-(n + i) * (n - i) * d) / (i * i);
    for (let j = 0; j < n; j++) {
      a[i][j] *= d;
    }
  }
  return a;
}

/** `gallery('ipjfact', n, k=0)`: Hankel matrix with factorial (or reciprocal factorial) entries. */
export function galleryIpjfact(nArg: unknown, kArg: unknown = 0): number[][] {
  const n = requireNonNegInt("gallery('ipjfact')", 'n', nArg);
  const k = assertFiniteInt("gallery('ipjfact')", 'k', kArg);
  if (k !== 0 && k !== 1) {
    throw new RangeError(`gallery('ipjfact'): k must be 0 or 1, got ${k}`);
  }
  assertMatrixElements("gallery('ipjfact')", n, n);
  if (n === 0) return [];

  const maxFact = 2 * n;
  const facts = new Array<number>(maxFact + 1);
  facts[0] = 1;
  for (let i = 1; i <= maxFact; i++) {
    facts[i] = facts[i - 1] * i;
  }

  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const f = facts[i + j + 2];
      out[i][j] = k === 0 ? f : 1 / f;
    }
  }
  return out;
}

/** `gallery('jordbloc', n, lambda=1)`: Single `n × n` Jordan block. */
export function galleryJordbloc(nArg: unknown, lambdaArg: unknown = 1): number[][] {
  const n = requireNonNegInt("gallery('jordbloc')", 'n', nArg);
  const lambda = requireFiniteNumber("gallery('jordbloc')", 'lambda', lambdaArg);
  assertMatrixElements("gallery('jordbloc')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    out[i][i] = lambda;
    if (i + 1 < n) out[i][i + 1] = 1;
  }
  return out;
}

/** `gallery('kahan', n | [m, n], theta=1.2, pert=25)`: Upper trapezoidal Kahan matrix. */
export function galleryKahan(
  dimsArg: unknown,
  thetaArg: unknown = 1.2,
  pertArg: unknown = 25
): number[][] {
  const [m, n] = parseMatrixShapeArg("gallery('kahan')", dimsArg);
  const theta = requireFiniteNumber("gallery('kahan')", 'theta', thetaArg);
  const pert = requireFiniteNumber("gallery('kahan')", 'pert', pertArg);
  assertMatrixElements("gallery('kahan')", m, n);
  const out = zeros2D(m, n);
  const r = Math.min(m, n);
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  for (let i = 0; i < r; i++) {
    const scale = Math.pow(s, i);
    out[i][i] = scale + pert * EPS * (n - i);
    for (let j = i + 1; j < n; j++) {
      out[i][j] = -c * scale;
    }
  }
  return out;
}

/** `gallery('kms', n, rho=0.5)`: Kac–Murdock–Szegő Toeplitz matrix `A[i][j] = rho^|i - j|`. */
export function galleryKms(nArg: unknown, rhoArg: unknown = 0.5): number[][] {
  const n = requireNonNegInt("gallery('kms')", 'n', nArg);
  const rho = requireFiniteNumber("gallery('kms')", 'rho', rhoArg);
  assertMatrixElements("gallery('kms')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = Math.pow(rho, Math.abs(i - j));
    }
  }
  return out;
}

/** `gallery('krylov', A | n, x?, j?)`: Krylov matrix `[x, A·x, A²·x, …, A^(j-1)·x]`. */
export function galleryKrylov(aArg: unknown, xArg?: unknown, jArg?: unknown): number[][] {
  let A: number[][];
  let n: number;
  if (typeof aArg === 'number') {
    n = assertPosInt("gallery('krylov')", 'n', aArg);
    assertMatrixElements("gallery('krylov')", n, n);
    const rng = mulberry32(0x17054e10 ^ (n * 73));
    const vals = normalSamples(rng, n * n);
    A = zeros2D(n, n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) A[i][j] = vals[i * n + j];
    }
  } else {
    const parsed = parseMatrix("gallery('krylov')", aArg as ComplexOrRealMatrixInput);
    if (parsed.isComplex) {
      throw new TypeError("gallery('krylov'): expected a real square matrix");
    }
    if (!isAllFiniteMatrix(parsed)) {
      throw new RangeError("gallery('krylov'): matrix A must contain only finite entries");
    }
    if (parsed.rows !== parsed.cols || parsed.rows === 0) {
      throw new RangeError(
        `gallery('krylov'): A must be a non-empty square matrix, got ${parsed.rows}×${parsed.cols}`
      );
    }
    n = parsed.rows;
    A = parsed.re;
  }

  const x =
    xArg === undefined
      ? new Array<number>(n).fill(1)
      : parseRealVector("gallery('krylov')", xArg, { requireFinite: true });
  if (x.length !== n) {
    throw new RangeError(`gallery('krylov'): x must have length ${n}, got ${x.length}`);
  }
  const jCount = jArg === undefined ? n : requireNonNegInt("gallery('krylov')", 'j', jArg);
  assertMatrixElements("gallery('krylov')", n, jCount);

  const out = zeros2D(n, jCount);
  if (jCount === 0) return out;
  let cur = x.slice();
  for (let col = 0; col < jCount; col++) {
    for (let i = 0; i < n; i++) out[i][col] = cur[i];
    if (col + 1 < jCount) {
      const next = new Array<number>(n).fill(0);
      for (let i = 0; i < n; i++) {
        let sum = 0;
        const row = A[i];
        for (let k = 0; k < n; k++) sum += row[k] * cur[k];
        next[i] = sum;
      }
      cur = next;
    }
  }
  return out;
}

/** `gallery('lauchli', n, mu=sqrt(eps))`: `(n + 1) × n` Lauchli least-squares test matrix. */
export function galleryLauchli(nArg: unknown, muArg: unknown = Math.sqrt(EPS)): number[][] {
  const n = requireNonNegInt("gallery('lauchli')", 'n', nArg);
  const mu = requireFiniteNumber("gallery('lauchli')", 'mu', muArg);
  assertMatrixElements("gallery('lauchli')", n + 1, n);
  const out = zeros2D(n + 1, n);
  for (let j = 0; j < n; j++) {
    out[0][j] = 1;
    out[j + 1][j] = mu;
  }
  return out;
}
