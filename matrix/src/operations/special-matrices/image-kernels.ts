/**
 * Mathematica image-processing kernel matrix builders (#1705):
 * `BoxMatrix`, `CrossMatrix`, `DiamondMatrix`, `DiskMatrix`, `GaussianMatrix`,
 * `GaborMatrix`, and `ShenCastanMatrix`.
 *
 * @packageDocumentation
 */

import {
  requireFiniteNumber,
  assertMatrixElements,
  requireNonNegInt,
  assertPosInt,
  typeNameOf,
  zeros2D,
} from './matrix-input.js';

/** Radius specification: scalar `r` or `[rRow, rCol]`. */
export type KernelRadiusSpec = number | readonly [number, number];

/** Matrix size specification: scalar `w` or `[wRow, wCol]`. */
export type KernelWidthSpec = number | readonly [number, number];

/** Radius and optional scale specification for Gaussian/Gabor/Shen-Castan kernels. */
export type ScaleKernelSpec =
  | number
  | readonly [number, number]
  | readonly [readonly [number, number], readonly [number, number]];

/** Options for {@link GaussianMatrix}. */
export interface GaussianMatrixOptions {
  /** Discretization method: `'Bessel'` (Lindeberg discrete Gaussian, default) or `'Gaussian'` (sampled). */
  method?: 'Bessel' | 'Gaussian';
  /** Whether to normalize the 0-th derivative kernel to sum to `1` (default `true`). */
  standardized?: boolean;
}

/** Options for {@link GaborMatrix}. */
export interface GaborMatrixOptions {
  /** Whether to normalize by the Gaussian envelope sum (default `true`). */
  standardized?: boolean;
}

/** Options for {@link ShenCastanMatrix}. */
export interface ShenCastanMatrixOptions {
  /** Whether to normalize the 0-th derivative kernel to sum to `1` (default `true`). */
  standardized?: boolean;
}

/** Parse a scalar non-negative finite radius or `[r1, r2]` pair. */
function parseRadiusPair(fn: string, r: unknown): [number, number] {
  if (typeof r === 'number') {
    const val = requireFiniteNumber(fn, 'r', r);
    if (val < 0) throw new RangeError(`${fn}: r must be non-negative, got ${val}`);
    return [val, val];
  }
  if (Array.isArray(r)) {
    if (r.length === 1) {
      const val = requireFiniteNumber(fn, 'r[0]', r[0]);
      if (val < 0) throw new RangeError(`${fn}: r[0] must be non-negative, got ${val}`);
      return [val, val];
    }
    if (r.length === 2) {
      const r1 = requireFiniteNumber(fn, 'r[0]', r[0]);
      const r2 = requireFiniteNumber(fn, 'r[1]', r[1]);
      if (r1 < 0 || r2 < 0) {
        throw new RangeError(`${fn}: radii must be non-negative, got [${r1}, ${r2}]`);
      }
      return [r1, r2];
    }
    throw new RangeError(`${fn}: radius array must have length 1 or 2, got ${r.length}`);
  }
  throw new TypeError(`${fn}: r must be a number or [r1, r2], got ${typeNameOf(r)}`);
}

/** Parse optional kernel matrix width `w` (defaulting to `[floor(2*r1)+1, floor(2*r2)+1]`). */
function parseWidthPair(fn: string, w: unknown, r1: number, r2: number): [number, number] {
  if (w === undefined) {
    return [Math.floor(2 * r1 + 1e-12) + 1, Math.floor(2 * r2 + 1e-12) + 1];
  }
  if (typeof w === 'number') {
    const size = assertPosInt(fn, 'w', w);
    return [size, size];
  }
  if (Array.isArray(w)) {
    if (w.length === 1) {
      const size = assertPosInt(fn, 'w[0]', w[0]);
      return [size, size];
    }
    if (w.length === 2) {
      const w1 = assertPosInt(fn, 'w[0]', w[0]);
      const w2 = assertPosInt(fn, 'w[1]', w[1]);
      return [w1, w2];
    }
    throw new RangeError(`${fn}: width array must have length 1 or 2, got ${w.length}`);
  }
  throw new TypeError(`${fn}: w must be a positive integer or [w1, w2], got ${typeNameOf(w)}`);
}

/** Parse `{ r, sigma }` specification for Gaussian/Gabor/Shen-Castan kernels. */
function parseScaleSpec(
  fn: string,
  spec: unknown
): { r1: number; r2: number; s1: number; s2: number } {
  if (typeof spec === 'number') {
    const r = requireNonNegInt(fn, 'r', spec);
    const s = r > 0 ? r / 2 : 0;
    return { r1: r, r2: r, s1: s, s2: s };
  }
  if (!Array.isArray(spec)) {
    throw new TypeError(
      `${fn}: expected r, [r, sigma], or [[r1, r2], [s1, s2]], got ${typeNameOf(spec)}`
    );
  }
  if (spec.length !== 2) {
    throw new RangeError(`${fn}: specification tuple must have length 2, got ${spec.length}`);
  }
  const [first, second] = spec;
  if (Array.isArray(first) || Array.isArray(second)) {
    if (
      !Array.isArray(first) ||
      first.length !== 2 ||
      !Array.isArray(second) ||
      second.length !== 2
    ) {
      throw new RangeError(`${fn}: anisotropic spec must be [[r1, r2], [s1, s2]]`);
    }
    const r1 = requireNonNegInt(fn, 'r1', first[0]);
    const r2 = requireNonNegInt(fn, 'r2', first[1]);
    const s1 = requireFiniteNumber(fn, 'sigma1', second[0]);
    const s2 = requireFiniteNumber(fn, 'sigma2', second[1]);
    if (s1 <= 0 || s2 <= 0) {
      throw new RangeError(`${fn}: sigma values must be positive, got [${s1}, ${s2}]`);
    }
    return { r1, r2, s1, s2 };
  }
  const r = requireNonNegInt(fn, 'r', first);
  const sigma = requireFiniteNumber(fn, 'sigma', second);
  if (sigma <= 0) {
    throw new RangeError(`${fn}: sigma must be positive, got ${sigma}`);
  }
  return { r1: r, r2: r, s1: sigma, s2: sigma };
}

/** Parse optional partial derivative order `n` or `[n1, n2]` (default `[0, 0]`). */
function parseDerivatives(fn: string, deriv: unknown): [number, number] {
  if (deriv === undefined) return [0, 0];
  if (typeof deriv === 'number') {
    const d = requireNonNegInt(fn, 'derivatives', deriv);
    return [d, d];
  }
  if (Array.isArray(deriv) && deriv.length === 2) {
    return [
      requireNonNegInt(fn, 'derivatives[0]', deriv[0]),
      requireNonNegInt(fn, 'derivatives[1]', deriv[1]),
    ];
  }
  throw new TypeError(
    `${fn}: derivatives must be a non-negative integer or [n1, n2], got ${typeNameOf(deriv)}`
  );
}

/**
 * Exponentially scaled modified Bessel function of the first kind:
 * `ive(n, x) = exp(-x) * I_n(x)` for integer `n >= 0`, `x >= 0`.
 *
 * Uses downward Miller recurrence normalized by the Neumann identity
 * `I_0(x) + 2 * Σ_{k>=1} I_k(x) = exp(x)`, yielding full IEEE 754 precision
 * without intermediate overflow.
 */
function besselIveTable(maxOrder: number, x: number): number[] {
  const out = new Array<number>(maxOrder + 1).fill(0);
  if (x === 0) {
    out[0] = 1;
    return out;
  }
  const start = Math.max(maxOrder, Math.ceil(x)) + Math.ceil(40 + 4 * Math.sqrt(x + 1));
  const vals = new Float64Array(start + 2);
  vals[start] = 1;
  vals[start + 1] = 0;

  for (let k = start; k >= 1; k--) {
    vals[k - 1] = ((2 * k) / x) * vals[k] + vals[k + 1];
    if (vals[k - 1] > 1e150) {
      const inv = 1e-150;
      for (let j = k - 1; j <= start; j++) vals[j] *= inv;
    }
  }

  let norm = vals[0];
  for (let k = 1; k <= start; k++) {
    norm += 2 * vals[k];
  }
  for (let k = 0; k <= maxOrder; k++) {
    out[k] = vals[k] / norm;
  }
  return out;
}

/** Probabilist's Hermite polynomial `He_n(z)`. */
function hermiteHe(n: number, z: number): number {
  if (n === 0) return 1;
  if (n === 1) return z;
  let hPrev2 = 1;
  let hPrev1 = z;
  for (let k = 2; k <= n; k++) {
    const cur = z * hPrev1 - (k - 1) * hPrev2;
    hPrev2 = hPrev1;
    hPrev1 = cur;
  }
  return hPrev1;
}

/**
 * Apply `order`-th discrete derivative to a 1-D symmetric kernel sampled on
 * `-(r + order) .. +(r + order)`, returning the central slice of length `2*r + 1`.
 */
function applyDiscreteDerivative(full: number[], r: number, order: number): number[] {
  let cur = full;
  let rem = order;
  // Apply second-order central difference (g[k+1] - 2g[k] + g[k-1]) in pairs,
  // and first-order central difference (g[k+1] - g[k-1])/2 if order is odd.
  while (rem >= 2) {
    const next = new Array<number>(cur.length - 2);
    for (let i = 0; i < next.length; i++) {
      next[i] = cur[i + 2] - 2 * cur[i + 1] + cur[i];
    }
    cur = next;
    rem -= 2;
  }
  if (rem === 1) {
    const next = new Array<number>(cur.length - 2);
    for (let i = 0; i < next.length; i++) {
      next[i] = 0.5 * (cur[i + 2] - cur[i]);
    }
    cur = next;
  }
  const targetLen = 2 * r + 1;
  const start = Math.floor((cur.length - targetLen) / 2);
  return cur.slice(start, start + targetLen);
}

/** Outer product `u ⊗ v` of two 1-D kernels. */
function outerProduct2D(u: number[], v: number[]): number[][] {
  const m = u.length;
  const n = v.length;
  const out = zeros2D(m, n);
  for (let i = 0; i < m; i++) {
    const ui = u[i];
    const row = out[i];
    for (let j = 0; j < n; j++) {
      const val = ui * v[j];
      row[j] = val === 0 ? 0 : val;
    }
  }
  return out;
}

/**
 * Construct a 2-D box (constant `1`s) kernel matrix, matching Wolfram `BoxMatrix[r, w]`.
 *
 * Entries are `1` within the rectangular box `|i - c₁| <= r₁` and `|j - c₂| <= r₂`
 * centered in a `w₁ × w₂` matrix, and `0` outside.
 *
 * @param r - Half-width `r` or `[rRow, rCol]` (non-negative).
 * @param w - Optional output matrix size `w` or `[wRow, wCol]` (defaults to `floor(2r) + 1`).
 * @returns Binary 0-1 box matrix.
 */
export function BoxMatrix(r: KernelRadiusSpec, w?: KernelWidthSpec): number[][] {
  const [r1, r2] = parseRadiusPair('BoxMatrix', r);
  const [w1, w2] = parseWidthPair('BoxMatrix', w, r1, r2);
  assertMatrixElements('BoxMatrix', w1, w2);

  const c1 = (w1 - 1) / 2;
  const c2 = (w2 - 1) / 2;
  const out = zeros2D(w1, w2);
  const tol = 1e-12;
  for (let i = 0; i < w1; i++) {
    if (Math.abs(i - c1) > r1 + tol) continue;
    for (let j = 0; j < w2; j++) {
      if (Math.abs(j - c2) <= r2 + tol) {
        out[i][j] = 1;
      }
    }
  }
  return out;
}

/**
 * Construct a 2-D cross-shaped kernel matrix, matching Wolfram `CrossMatrix[r, w]`.
 *
 * Entries are `1` along the centered horizontal and vertical arms of half-lengths
 * `r₂` and `r₁` inside a `w₁ × w₂` matrix, and `0` elsewhere.
 *
 * @param r - Arm half-length `r` or `[rRow, rCol]` (non-negative).
 * @param w - Optional output matrix size `w` or `[wRow, wCol]` (defaults to `floor(2r) + 1`).
 * @returns Binary 0-1 cross matrix.
 */
export function CrossMatrix(r: KernelRadiusSpec, w?: KernelWidthSpec): number[][] {
  const [r1, r2] = parseRadiusPair('CrossMatrix', r);
  const [w1, w2] = parseWidthPair('CrossMatrix', w, r1, r2);
  assertMatrixElements('CrossMatrix', w1, w2);

  const c1 = (w1 - 1) / 2;
  const c2 = (w2 - 1) / 2;
  const arm1 = w1 % 2 === 0 ? 0.5 : 0;
  const arm2 = w2 % 2 === 0 ? 0.5 : 0;
  const out = zeros2D(w1, w2);
  const tol = 1e-12;
  for (let i = 0; i < w1; i++) {
    const di = Math.abs(i - c1);
    for (let j = 0; j < w2; j++) {
      const dj = Math.abs(j - c2);
      const onHoriz = di <= arm1 + tol && dj <= r2 + tol;
      const onVert = dj <= arm2 + tol && di <= r1 + tol;
      if (onHoriz || onVert) {
        out[i][j] = 1;
      }
    }
  }
  return out;
}

/**
 * Construct a 2-D diamond (L₁-ball) kernel matrix, matching Wolfram `DiamondMatrix[r, w]`.
 *
 * Entries are `1` where `|i - c₁| / r₁ + |j - c₂| / r₂ <= 1` (or at the center when `r = 0`),
 * and `0` elsewhere.
 *
 * @param r - Diamond radius `r` or `[rRow, rCol]` (non-negative).
 * @param w - Optional output matrix size `w` or `[wRow, wCol]` (defaults to `floor(2r) + 1`).
 * @returns Binary 0-1 diamond matrix.
 */
export function DiamondMatrix(r: KernelRadiusSpec, w?: KernelWidthSpec): number[][] {
  const [r1, r2] = parseRadiusPair('DiamondMatrix', r);
  const [w1, w2] = parseWidthPair('DiamondMatrix', w, r1, r2);
  assertMatrixElements('DiamondMatrix', w1, w2);

  const c1 = (w1 - 1) / 2;
  const c2 = (w2 - 1) / 2;
  const out = zeros2D(w1, w2);
  const tol = 1e-12;
  for (let i = 0; i < w1; i++) {
    const di = Math.abs(i - c1);
    for (let j = 0; j < w2; j++) {
      const dj = Math.abs(j - c2);
      let inside: boolean;
      if (r1 === 0 && r2 === 0) {
        inside = di <= tol && dj <= tol;
      } else if (r1 === 0) {
        inside = di <= tol && dj <= r2 + tol;
      } else if (r2 === 0) {
        inside = dj <= tol && di <= r1 + tol;
      } else {
        inside = di / r1 + dj / r2 <= 1 + tol;
      }
      if (inside) out[i][j] = 1;
    }
  }
  return out;
}

/**
 * Construct a 2-D disk (L₂-ball / ellipse) kernel matrix, matching Wolfram `DiskMatrix[r, w]`.
 *
 * Uses the Wolfram radius convention `((i - c₁)/(r₁ + 0.5))² + ((j - c₂)/(r₂ + 0.5))² <= 1`,
 * so `DiskMatrix(1)` is a 3×3 matrix of all `1`s and `DiskMatrix(2)` is a 5×5 matrix with
 * the four corners equal to `0` (21 ones).
 *
 * @param r - Disk radius `r` or ellipse semi-axes `[rRow, rCol]` (non-negative).
 * @param w - Optional output matrix size `w` or `[wRow, wCol]` (defaults to `floor(2r) + 1`).
 * @returns Binary 0-1 disk matrix.
 */
export function DiskMatrix(r: KernelRadiusSpec, w?: KernelWidthSpec): number[][] {
  const [r1, r2] = parseRadiusPair('DiskMatrix', r);
  const [w1, w2] = parseWidthPair('DiskMatrix', w, r1, r2);
  assertMatrixElements('DiskMatrix', w1, w2);

  const c1 = (w1 - 1) / 2;
  const c2 = (w2 - 1) / 2;
  const a1 = r1 + 0.5;
  const a2 = r2 + 0.5;
  const out = zeros2D(w1, w2);
  const tol = 1e-12;
  for (let i = 0; i < w1; i++) {
    const y = (i - c1) / a1;
    const y2 = y * y;
    for (let j = 0; j < w2; j++) {
      const x = (j - c2) / a2;
      if (y2 + x * x <= 1 + tol) {
        out[i][j] = 1;
      }
    }
  }
  return out;
}

/** Build a 1-D Gaussian (or Gaussian derivative) kernel of length `2*r + 1`. */
function gaussian1D(
  r: number,
  sigma: number,
  order: number,
  method: 'Bessel' | 'Gaussian',
  standardized: boolean
): number[] {
  if (r === 0) {
    return order === 0 ? [1] : [0];
  }
  if (method === 'Bessel') {
    const pad = order;
    const half = r + pad;
    const t = sigma * sigma;
    const ive = besselIveTable(half, t);
    const full = new Array<number>(2 * half + 1);
    for (let idx = 0; idx < full.length; idx++) {
      full[idx] = ive[Math.abs(idx - half)];
    }
    const kernel = order === 0 ? full : applyDiscreteDerivative(full, r, order);
    if (standardized) {
      let baseSum = 0;
      for (let k = -r; k <= r; k++) baseSum += ive[Math.abs(k)];
      if (baseSum > 0) {
        for (let i = 0; i < kernel.length; i++) kernel[i] /= baseSum;
      }
    }
    return kernel;
  }

  // Sampled continuous Gaussian (and analytic Hermite derivatives).
  const len = 2 * r + 1;
  const base = new Array<number>(len);
  let baseSum = 0;
  for (let i = 0; i < len; i++) {
    const x = i - r;
    const g = Math.exp(-(x * x) / (2 * sigma * sigma));
    base[i] = g;
    baseSum += g;
  }
  const scale = standardized ? baseSum : Math.sqrt(2 * Math.PI) * sigma;
  const out = new Array<number>(len);
  const sign = order % 2 === 0 ? 1 : -1;
  const invSigmaPow = Math.pow(sigma, -order);
  for (let i = 0; i < len; i++) {
    const x = i - r;
    const derivFactor = order === 0 ? 1 : sign * invSigmaPow * hermiteHe(order, x / sigma);
    const val = (derivFactor * base[i]) / scale;
    out[i] = val === 0 ? 0 : val;
  }
  return out;
}

/**
 * Construct a 2-D Gaussian smoothing or Gaussian-derivative kernel matrix, matching
 * Wolfram `GaussianMatrix[spec, derivatives, options]`.
 *
 * Defaults to `sigma = r / 2`, `derivatives = [0, 0]`, `method = 'Bessel'` (Lindeberg's
 * discrete scale-space kernel `exp(-σ²) I_k(σ²)`), and `standardized = true`.
 *
 * @param spec - Radius `r`, `[r, sigma]`, or anisotropic `[[r1, r2], [sigma1, sigma2]]`.
 * @param derivatives - Optional partial derivative orders `n` or `[nRow, nCol]` (default `[0, 0]`).
 * @param options - Optional `{ method?: 'Bessel' | 'Gaussian', standardized?: boolean }`.
 * @returns A `(2*r1 + 1) × (2*r2 + 1)` Gaussian kernel matrix.
 */
export function GaussianMatrix(
  spec: ScaleKernelSpec,
  derivatives?: number | readonly [number, number],
  options: GaussianMatrixOptions = {}
): number[][] {
  const { r1, r2, s1, s2 } = parseScaleSpec('GaussianMatrix', spec);
  const [d1, d2] = parseDerivatives('GaussianMatrix', derivatives);
  if (typeof options !== 'object' || options === null) {
    throw new TypeError(`GaussianMatrix: options must be an object, got ${typeNameOf(options)}`);
  }
  const method = options.method ?? 'Bessel';
  if (method !== 'Bessel' && method !== 'Gaussian') {
    throw new RangeError(
      `GaussianMatrix: method must be 'Bessel' or 'Gaussian', got '${String(method)}'`
    );
  }
  const standardized = options.standardized ?? true;
  if (typeof standardized !== 'boolean') {
    throw new TypeError(
      `GaussianMatrix: standardized must be a boolean, got ${typeNameOf(standardized)}`
    );
  }

  const m = 2 * r1 + 1;
  const n = 2 * r2 + 1;
  assertMatrixElements('GaussianMatrix', m, n);

  const k1 = gaussian1D(r1, s1, d1, method, standardized);
  const k2 = gaussian1D(r2, s2, d2, method, standardized);
  return outerProduct2D(k1, k2);
}

/**
 * Construct a 2-D real Gabor filter kernel matrix, matching Wolfram `GaborMatrix[spec, k, phi]`.
 *
 * Evaluates `env(x) * cos(k · x + phi)` over a `(2*r1 + 1) × (2*r2 + 1)` centered grid,
 * where `env(x)` is an isotropic or wave-aligned anisotropic Gaussian envelope normalized
 * by `Σ env(x)` when `standardized = true`.
 *
 * @param spec - Radius `r`, `[r, sigma]`, or anisotropic `[[r1, r2], [sigma1, sigma2]]`.
 * @param k - 2-element wave vector `[kRow, kCol]`.
 * @param phi - Phase offset in radians (default `0`).
 * @param options - Optional `{ standardized?: boolean }` (default `{ standardized: true }`).
 * @returns A `(2*r1 + 1) × (2*r2 + 1)` real Gabor kernel matrix.
 */
export function GaborMatrix(
  spec: ScaleKernelSpec,
  k: readonly [number, number],
  phi: number = 0,
  options: GaborMatrixOptions = {}
): number[][] {
  const { r1, r2, s1, s2 } = parseScaleSpec('GaborMatrix', spec);
  if (!Array.isArray(k) || k.length !== 2) {
    throw new TypeError(`GaborMatrix: k must be a 2-element array [k1, k2], got ${typeNameOf(k)}`);
  }
  const k1 = requireFiniteNumber('GaborMatrix', 'k[0]', k[0]);
  const k2 = requireFiniteNumber('GaborMatrix', 'k[1]', k[1]);
  const phase = requireFiniteNumber('GaborMatrix', 'phi', phi);
  if (typeof options !== 'object' || options === null) {
    throw new TypeError(`GaborMatrix: options must be an object, got ${typeNameOf(options)}`);
  }
  const standardized = options.standardized ?? true;
  if (typeof standardized !== 'boolean') {
    throw new TypeError(
      `GaborMatrix: standardized must be a boolean, got ${typeNameOf(standardized)}`
    );
  }

  const m = 2 * r1 + 1;
  const n = 2 * r2 + 1;
  assertMatrixElements('GaborMatrix', m, n);
  if (r1 === 0 && r2 === 0) {
    const val = Math.cos(phase);
    return [[val === 0 ? 0 : val]];
  }
  if (s1 <= 0 || s2 <= 0) {
    throw new RangeError('GaborMatrix: sigma must be positive for non-zero radius');
  }

  const kNorm = Math.hypot(k1, k2);
  const ux = kNorm > 0 ? k1 / kNorm : 1;
  const uy = kNorm > 0 ? k2 / kNorm : 0;

  const env = zeros2D(m, n);
  let envSum = 0;
  for (let i = 0; i < m; i++) {
    const x1 = i - r1;
    for (let j = 0; j < n; j++) {
      const x2 = j - r2;
      const u = ux * x1 + uy * x2;
      const v = -uy * x1 + ux * x2;
      const e = Math.exp(-(u * u) / (2 * s1 * s1) - (v * v) / (2 * s2 * s2));
      env[i][j] = e;
      envSum += e;
    }
  }

  const normFactor = standardized ? envSum : 2 * Math.PI * s1 * s2;
  const out = zeros2D(m, n);
  for (let i = 0; i < m; i++) {
    const x1 = i - r1;
    for (let j = 0; j < n; j++) {
      const x2 = j - r2;
      const val = (env[i][j] * Math.cos(k1 * x1 + k2 * x2 + phase)) / normFactor;
      out[i][j] = val === 0 ? 0 : val;
    }
  }
  return out;
}

/** Build a 1-D Shen–Castan exponential filter kernel (or derivative) of length `2*r + 1`. */
function shenCastan1D(r: number, sigma: number, order: number, standardized: boolean): number[] {
  if (r === 0) {
    return order === 0 ? [1] : [0];
  }
  const a = Math.exp(-Math.SQRT2 / sigma);
  const coeff = (1 - a) / (1 + a);
  const half = r + order;
  const full = new Array<number>(2 * half + 1);
  for (let idx = 0; idx < full.length; idx++) {
    full[idx] = coeff * Math.pow(a, Math.abs(idx - half));
  }
  const kernel = order === 0 ? full : applyDiscreteDerivative(full, r, order);
  if (standardized) {
    let baseSum = 0;
    for (let k = -r; k <= r; k++) baseSum += coeff * Math.pow(a, Math.abs(k));
    if (baseSum > 0) {
      for (let i = 0; i < kernel.length; i++) kernel[i] /= baseSum;
    }
  }
  return kernel;
}

/**
 * Construct a 2-D Shen–Castan exponential (ISEF) smoothing or derivative kernel matrix,
 * matching Wolfram `ShenCastanMatrix[spec, derivatives, options]`.
 *
 * Separable product of 1-D discrete exponential filters `((1 - a)/(1 + a)) a^|k|` where
 * `a = exp(-√2 / σ)` (default `σ = r / 2`), normalized to unit sum when `standardized = true`.
 *
 * @param spec - Radius `r`, `[r, sigma]`, or anisotropic `[[r1, r2], [sigma1, sigma2]]`.
 * @param derivatives - Optional partial derivative orders `n` or `[nRow, nCol]` (default `[0, 0]`).
 * @param options - Optional `{ standardized?: boolean }` (default `{ standardized: true }`).
 * @returns A `(2*r1 + 1) × (2*r2 + 1)` Shen–Castan kernel matrix.
 */
export function ShenCastanMatrix(
  spec: ScaleKernelSpec,
  derivatives?: number | readonly [number, number],
  options: ShenCastanMatrixOptions = {}
): number[][] {
  const { r1, r2, s1, s2 } = parseScaleSpec('ShenCastanMatrix', spec);
  const [d1, d2] = parseDerivatives('ShenCastanMatrix', derivatives);
  if (typeof options !== 'object' || options === null) {
    throw new TypeError(`ShenCastanMatrix: options must be an object, got ${typeNameOf(options)}`);
  }
  const standardized = options.standardized ?? true;
  if (typeof standardized !== 'boolean') {
    throw new TypeError(
      `ShenCastanMatrix: standardized must be a boolean, got ${typeNameOf(standardized)}`
    );
  }

  const m = 2 * r1 + 1;
  const n = 2 * r2 + 1;
  assertMatrixElements('ShenCastanMatrix', m, n);

  const k1 = shenCastan1D(r1, s1, d1, standardized);
  const k2 = shenCastan1D(r2, s2, d2, standardized);
  return outerProduct2D(k1, k2);
}
