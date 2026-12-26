/**
 * Subspace (super-resolution) frequency estimation: MUSIC and the eigenvector method, as
 * pseudospectra (`pmusic`, `peig`, Mathcad `music`) and as root searches (`rootmusic`,
 * `rooteig`).
 *
 * The model is `p` complex exponentials in white noise. A real sinusoid is two complex
 * exponentials, so `p` is twice the number of real sinusoids.
 *
 * @packageDocumentation
 */
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { eigh, lstsq } from '@danielsimonjr/mathts-matrix';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { unwrapComplexND } from '../fft-axis-core.js';
import { polyRootsAberth } from '../filters/filter-transforms.js';
import {
  frequencyBins,
  windowSamples,
  type SpectralWindow,
} from '../spectral/averaged-spectrum.js';
import { checkOptions, integerInRange, positiveNumber } from '../spectral/spectral-options.js';

/** Options that {@link pmusic}, {@link peig}, {@link rootmusic} and {@link rooteig} share. */
export interface SubspaceOptions {
  /** Sample rate in Hz (default 1). MATLAB without a sample rate is `2 * Math.PI`. */
  fs?: number;
  /** Read the input as an autocorrelation matrix instead of a signal. */
  corr?: boolean;
  /**
   * Upper limit of the noise subspace: an eigenvalue below `threshold` times the smallest one is
   * noise even when it is among the `p` largest. It must be at least 1.
   */
  threshold?: number;
  /** Segment length for a vector signal: the size of the autocorrelation matrix (default `2 p`). */
  nperseg?: number;
  /** Samples that two segments share (default `nperseg - 1`). */
  noverlap?: number;
  /** Window applied to each segment (default: rectangular). */
  window?: SpectralWindow;
}

/** Options for {@link pmusic} and {@link peig}. */
export interface PseudospectrumOptions extends SubspaceOptions {
  /** Number of DFT points (default 256). */
  nfft?: number;
  /** One-sided output (default: `true` for a real input). There is no factor of 2. */
  onesided?: boolean;
}

/** Pseudospectrum of {@link pmusic} and {@link peig}. */
export interface PseudospectrumResult {
  /** Pseudospectrum: its peaks mark frequencies, their height is not a power. */
  pseudospectrum: number[];
  /** Frequency of each value in the unit of `fs`. */
  frequencies: number[];
  /** Eigenvalues of the autocorrelation matrix, largest first. */
  eigenvalues: number[];
}

/** Frequencies and powers of {@link rootmusic} and {@link rooteig}. */
export interface RootSubspaceResult {
  /** Frequency of each complex exponential in the unit of `fs`, in `(-fs/2, fs/2]`. */
  frequencies: number[];
  /** Power of each complex exponential. */
  powers: number[];
}

interface ComplexVector {
  re: Float64Array;
  im: Float64Array;
}

interface EigenBasis {
  /** Eigenvalues, largest first. */
  values: number[];
  /** Orthonormal eigenvectors in the order of `values`. */
  vectors: ComplexVector[];
  /** Dimension of the signal subspace. */
  signalCount: number;
  real: boolean;
}

const SUBSPACE_KEYS = ['fs', 'corr', 'threshold', 'nperseg', 'noverlap', 'window'] as const;

/** `mean(x x^H)` over the rows of a data matrix. */
function correlationOfRows(rows: readonly ComplexVector[], m: number): ComplexVector {
  const re = new Float64Array(m * m);
  const im = new Float64Array(m * m);
  for (const row of rows) {
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        re[i * m + j] += (row.re[i] * row.re[j] + row.im[i] * row.im[j]) / rows.length;
        im[i * m + j] += (row.im[i] * row.re[j] - row.re[i] * row.im[j]) / rows.length;
      }
    }
  }
  return { re, im };
}

/** Eigen decomposition of a Hermitian matrix (row-major), largest eigenvalue first. */
function hermitianEigen(
  R: ComplexVector,
  m: number,
  real: boolean
): Omit<EigenBasis, 'signalCount'> {
  if (real) {
    const { values, vectors } = eigh(
      Array.from({ length: m }, (_, i) => Array.from(R.re.subarray(i * m, (i + 1) * m)))
    );
    const order = Array.from({ length: m }, (_, i) => m - 1 - i);
    return {
      real,
      values: order.map((i) => values[i]),
      vectors: order.map((i) => ({
        re: Float64Array.from(vectors, (row) => row[i]),
        im: new Float64Array(m),
      })),
    };
  }
  // [[A, -B], [B, A]] is real symmetric; each eigenvalue of A + iB occurs twice in it, with the
  // eigenvectors [Re v; Im v] and [-Im v; Re v]. Gram-Schmidt keeps one of each pair.
  const block = Array.from({ length: 2 * m }, (_, r) =>
    Array.from({ length: 2 * m }, (_, c) => {
      const at = (r % m) * m + (c % m);
      if (r < m === c < m) return R.re[at];
      return r < m ? -R.im[at] : R.im[at];
    })
  );
  const { values, vectors } = eigh(block);
  const kept: ComplexVector[] = [];
  const keptValues: number[] = [];
  for (let c = 2 * m - 1; c >= 0 && kept.length < m; c--) {
    const re = Float64Array.from({ length: m }, (_, i) => vectors[i][c]);
    const im = Float64Array.from({ length: m }, (_, i) => vectors[i + m][c]);
    for (const v of kept) {
      let pr = 0;
      let pi = 0;
      for (let i = 0; i < m; i++) {
        pr += v.re[i] * re[i] + v.im[i] * im[i];
        pi += v.re[i] * im[i] - v.im[i] * re[i];
      }
      for (let i = 0; i < m; i++) {
        re[i] -= pr * v.re[i] - pi * v.im[i];
        im[i] -= pr * v.im[i] + pi * v.re[i];
      }
    }
    const norm = Math.hypot(...re, ...im);
    // The partner of a kept vector leaves only rounding error.
    if (norm < 1e-6) continue;
    kept.push({ re: re.map((v) => v / norm), im: im.map((v) => v / norm) });
    keptValues.push(values[c]);
  }
  return { real, values: keptValues, vectors: kept };
}

/** Data matrix of the input: its rows, or the overlapping windowed segments of a vector. */
function dataRows(
  fn: string,
  x: unknown,
  p: number,
  opts: Partial<SubspaceOptions>
): { rows: ComplexVector[]; m: number; real: boolean } {
  const { shape, re, im } = unwrapComplexND(fn, x);
  if (shape.length < 1 || shape.length > 2) {
    throw new RangeError(`${fn}: the input must be a vector or a matrix`);
  }
  if (!re.every(Number.isFinite) || !im.every(Number.isFinite)) {
    throw new RangeError(`${fn}: the input must be finite`);
  }
  const real = im.every((v) => v === 0);
  if (shape.length === 2) {
    if (opts.nperseg !== undefined || opts.noverlap !== undefined || opts.window !== undefined) {
      throw new RangeError(`${fn}: nperseg, noverlap and window apply to a vector signal only`);
    }
    const [count, m] = shape;
    const rows = Array.from({ length: count }, (_, r) => ({
      re: re.subarray(r * m, (r + 1) * m),
      im: im.subarray(r * m, (r + 1) * m),
    }));
    return { rows, m, real };
  }
  if (opts.corr === true) {
    throw new RangeError(`${fn}: corr needs a square autocorrelation matrix`);
  }
  const n = shape[0];
  const m = integerInRange(fn, 'nperseg', opts.nperseg ?? 2 * p, 1);
  if (m > n) throw new RangeError(`${fn}: nperseg (${m}) exceeds the signal length (${n})`);
  const step = m - integerInRange(fn, 'noverlap', opts.noverlap ?? m - 1, 0, m - 1);
  const win = windowSamples(fn, opts.window ?? 'rectangular', m, false);
  const rows: ComplexVector[] = [];
  for (let start = 0; start + m <= n; start += step) {
    rows.push({
      re: Float64Array.from(win, (w, i) => w * re[start + i]),
      im: Float64Array.from(win, (w, i) => w * im[start + i]),
    });
  }
  return { rows, m, real };
}

function signalBasis(
  fn: string,
  x: unknown,
  pInput: number,
  opts: Partial<SubspaceOptions>
): EigenBasis {
  const p = integerInRange(fn, 'p', pInput, 1);
  const { rows, m, real } = dataRows(fn, x, p, opts);
  if (p >= m) {
    throw new RangeError(
      `${fn}: p (${p}) must be less than the size of the autocorrelation matrix (${m})`
    );
  }
  let R: ComplexVector;
  if (opts.corr === true) {
    if (rows.length !== m) throw notSquareError(`${fn}: the autocorrelation matrix must be square`);
    R = {
      re: Float64Array.from({ length: m * m }, (_, k) => rows[Math.floor(k / m)].re[k % m]),
      im: Float64Array.from({ length: m * m }, (_, k) => rows[Math.floor(k / m)].im[k % m]),
    };
    const size = R.re.reduce((s, v) => Math.max(s, Math.abs(v)), 0);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        const dRe = R.re[i * m + j] - R.re[j * m + i];
        const dIm = R.im[i * m + j] + R.im[j * m + i];
        if (Math.hypot(dRe, dIm) > 1e-10 * size) {
          throw new RangeError(`${fn}: the autocorrelation matrix must be Hermitian`);
        }
      }
    }
  } else {
    R = correlationOfRows(rows, m);
  }
  const basis = hermitianEigen(R, m, real);
  let signalCount = p;
  if (opts.threshold !== undefined) {
    const threshold = positiveNumber(fn, 'threshold', opts.threshold);
    if (threshold < 1) throw new RangeError(`${fn}: threshold must be at least 1`);
    const limit = threshold * basis.values[m - 1];
    signalCount = Math.min(p, basis.values.filter((v) => v > limit).length);
  }
  return { ...basis, signalCount };
}

/** Weights of the noise eigenvectors: 1 for MUSIC, `1 / lambda` for the eigenvector method. */
function noiseWeights(basis: EigenBasis, method: 'music' | 'eigenvector'): number[] {
  // Rounding can make the eigenvalue of a noise-free signal 0 or negative.
  const floor = basis.values[0] * Number.EPSILON;
  return basis.values
    .slice(basis.signalCount)
    .map((v) => (method === 'music' ? 1 : 1 / Math.max(v, floor)));
}

/** `sum_k weight_k |v_k^H e(f)|²` on the `nfft`-point DFT grid. */
function noiseProjection(
  vectors: readonly ComplexVector[],
  weights: readonly number[],
  nfft: number
): Float64Array {
  const total = new Float64Array(nfft);
  vectors.forEach((v, k) => {
    // v^H e(f) = conj(sum v[i] exp(-2 pi i f)), the conjugate of the DFT of v.
    const re = new Float64Array(nfft);
    const im = new Float64Array(nfft);
    v.re.forEach((value, i) => {
      re[i % nfft] += value;
      im[i % nfft] += v.im[i];
    });
    const V = fftExactFloat64(re, im, false);
    for (let i = 0; i < nfft; i++) total[i] += weights[k] * (V.real[i] ** 2 + V.imag[i] ** 2);
  });
  return total;
}

function pseudospectrum(
  fn: string,
  x: unknown,
  p: number,
  opts: PseudospectrumOptions | undefined,
  method: 'music' | 'eigenvector'
): PseudospectrumResult {
  const o = checkOptions(fn, opts, [...SUBSPACE_KEYS, 'nfft', 'onesided']);
  const fs = positiveNumber(fn, 'fs', o.fs ?? 1);
  const nfft = integerInRange(fn, 'nfft', o.nfft ?? 256, 1);
  const basis = signalBasis(fn, x, p, o);
  const projection = noiseProjection(
    basis.vectors.slice(basis.signalCount),
    noiseWeights(basis, method),
    nfft
  );
  const frequencies = frequencyBins(nfft, fs, o.onesided ?? basis.real);
  return {
    pseudospectrum: frequencies.map((_, k) => 1 / projection[k]),
    frequencies,
    eigenvalues: basis.values,
  };
}

/**
 * MUSIC pseudospectrum — MATLAB `pmusic`: `1 / sum |v_k^H e(f)|²` over the noise eigenvectors of
 * the autocorrelation matrix.
 *
 * @param x - Real or complex signal vector; a matrix whose rows are observations (sensor
 *   snapshots); or, with `corr: true`, an autocorrelation matrix
 * @param p - Number of complex exponentials (2 for each real sinusoid)
 * @param opts - {@link PseudospectrumOptions}
 * @returns `{ pseudospectrum, frequencies, eigenvalues }`
 */
export function pmusic(x: unknown, p: number, opts?: PseudospectrumOptions): PseudospectrumResult {
  return pseudospectrum('pmusic', x, p, opts, 'music');
}

/**
 * Eigenvector-method pseudospectrum — MATLAB `peig`: MUSIC with each noise eigenvector weighted
 * by the reciprocal of its eigenvalue.
 *
 * @param x - Input as for {@link pmusic}
 * @param p - Number of complex exponentials
 * @param opts - {@link PseudospectrumOptions}
 * @returns `{ pseudospectrum, frequencies, eigenvalues }`
 */
export function peig(x: unknown, p: number, opts?: PseudospectrumOptions): PseudospectrumResult {
  return pseudospectrum('peig', x, p, opts, 'eigenvector');
}

/** Roots of a polynomial with descending complex coefficients. */
function rootsOfComplex(c: ComplexVector, real: boolean): { re: number; im: number }[] {
  const n = c.re.length;
  if (real) return polyRootsAberth(Array.from(c.re));
  // Durand-Kerner on the monic complex polynomial; the leading coefficient is not 0 because the
  // noise subspace holds a vector whose first and last elements differ from 0.
  const lead = c.re[0] ** 2 + c.im[0] ** 2;
  const mono = Array.from({ length: n }, (_, i) => ({
    re: (c.re[i] * c.re[0] + c.im[i] * c.im[0]) / lead,
    im: (c.im[i] * c.re[0] - c.re[i] * c.im[0]) / lead,
  }));
  const degree = n - 1;
  const z = Array.from({ length: degree }, (_, k) => {
    const angle = (2 * Math.PI * k) / degree + 0.4;
    return { re: 0.95 * Math.cos(angle), im: 0.95 * Math.sin(angle) };
  });
  for (let step = 0; step < 1000; step++) {
    let change = 0;
    for (let k = 0; k < degree; k++) {
      let pr = 1;
      let pi = 0;
      for (let i = 1; i < n; i++) {
        const t = pr * z[k].re - pi * z[k].im + mono[i].re;
        pi = pr * z[k].im + pi * z[k].re + mono[i].im;
        pr = t;
      }
      let qr = 1;
      let qi = 0;
      for (let j = 0; j < degree; j++) {
        if (j === k) continue;
        const dr = z[k].re - z[j].re;
        const di = z[k].im - z[j].im;
        const t = qr * dr - qi * di;
        qi = qr * di + qi * dr;
        qr = t;
      }
      const d = qr * qr + qi * qi;
      if (d === 0) continue;
      const sr = (pr * qr + pi * qi) / d;
      const si = (pi * qr - pr * qi) / d;
      z[k] = { re: z[k].re - sr, im: z[k].im - si };
      change = Math.max(change, Math.hypot(sr, si) / Math.max(1, Math.hypot(z[k].re, z[k].im)));
    }
    if (change < 1e-15) break;
  }
  return z;
}

function rootSubspace(
  fn: string,
  x: unknown,
  p: number,
  opts: SubspaceOptions | undefined,
  method: 'music' | 'eigenvector'
): RootSubspaceResult {
  const o = checkOptions(fn, opts, [...SUBSPACE_KEYS]);
  const fs = positiveNumber(fn, 'fs', o.fs ?? 1);
  const basis = signalBasis(fn, x, p, o);
  const m = basis.values.length;
  const weights = noiseWeights(basis, method);
  const top = Math.max(...weights);
  // D(z) = sum_k w_k V_k(z) conj(V_k)(1/z): the sums along the diagonals of the noise projector.
  const c: ComplexVector = { re: new Float64Array(2 * m - 1), im: new Float64Array(2 * m - 1) };
  basis.vectors.slice(basis.signalCount).forEach((v, k) => {
    const w = weights[k] / top;
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        // e^H v v^H e has the term conj(z^i) v_i conj(v_j) z^j = v_i conj(v_j) z^(j - i).
        const at = m - 1 - (j - i);
        c.re[at] += w * (v.re[i] * v.re[j] + v.im[i] * v.im[j]);
        c.im[at] += w * (v.im[i] * v.re[j] - v.re[i] * v.im[j]);
      }
    }
  });
  if (basis.real) {
    // Rounding must not break the symmetry that pairs each root with its reciprocal.
    for (let i = 0; i < m; i++) c.re[i] = c.re[2 * m - 2 - i];
  }
  const roots = rootsOfComplex(c, basis.real).sort(
    (a, b) => Math.abs(Math.hypot(a.re, a.im) - 1) - Math.abs(Math.hypot(b.re, b.im) - 1)
  );
  // The roots come in pairs z, 1/conj(z) with one angle. Keep one root of each pair.
  const angles: number[] = [];
  while (angles.length < basis.signalCount && roots.length > 0) {
    const z = roots.shift();
    if (z === undefined) break;
    const r2 = z.re * z.re + z.im * z.im;
    const mirror = { re: z.re / r2, im: z.im / r2 };
    let partner = -1;
    let best = Infinity;
    roots.forEach((r, i) => {
      const d = Math.hypot(r.re - mirror.re, r.im - mirror.im);
      if (d < best) {
        best = d;
        partner = i;
      }
    });
    if (partner >= 0) roots.splice(partner, 1);
    angles.push(Math.atan2(z.im, z.re));
  }
  return {
    frequencies: angles.map((w) => (w * fs) / (2 * Math.PI)),
    powers: exponentialPowers(basis, angles),
  };
}

/**
 * Powers of the exponentials: `lambda_i - sigma² = sum_k P_k |v_i^H e(w_k)|²` for the signal
 * eigenvectors, with `sigma²` the mean of the noise eigenvalues. The equations are those of MATLAB;
 * they lose digits when two exponentials have almost the same power.
 */
function exponentialPowers(basis: EigenBasis, angles: readonly number[]): number[] {
  if (angles.length === 0) return [];
  const noise = basis.values.slice(basis.signalCount);
  const sigma2 = noise.reduce((s, v) => s + v, 0) / noise.length;
  const A = basis.vectors.slice(0, basis.signalCount).map((v) =>
    angles.map((w) => {
      let re = 0;
      let im = 0;
      for (let i = 0; i < v.re.length; i++) {
        const cos = Math.cos(w * i);
        const sin = Math.sin(w * i);
        re += v.re[i] * cos + v.im[i] * sin;
        im += v.re[i] * sin - v.im[i] * cos;
      }
      return re * re + im * im;
    })
  );
  return lstsq(
    A,
    basis.values.slice(0, basis.signalCount).map((v) => v - sigma2)
  );
}

/**
 * Frequencies and powers of complex exponentials by the root MUSIC algorithm — MATLAB
 * `rootmusic`: the angles of the `p` roots of the MUSIC polynomial that are closest to the unit
 * circle, closest first.
 *
 * @param x - Input as for {@link pmusic}
 * @param p - Number of complex exponentials (2 for each real sinusoid, which then gives `f` and
 *   `-f` with half the power each)
 * @param opts - {@link SubspaceOptions}
 * @returns `{ frequencies, powers }`
 */
export function rootmusic(x: unknown, p: number, opts?: SubspaceOptions): RootSubspaceResult {
  return rootSubspace('rootmusic', x, p, opts, 'music');
}

/**
 * Frequencies and powers of complex exponentials by the root eigenvector method — MATLAB
 * `rooteig`: {@link rootmusic} with the noise eigenvectors weighted by `1 / lambda`.
 *
 * @param x - Input as for {@link pmusic}
 * @param p - Number of complex exponentials
 * @param opts - {@link SubspaceOptions}
 * @returns `{ frequencies, powers }`
 */
export function rooteig(x: unknown, p: number, opts?: SubspaceOptions): RootSubspaceResult {
  return rootSubspace('rooteig', x, p, opts, 'eigenvector');
}

/**
 * MUSIC pseudospectrum from the eigenvectors of an autocorrelation matrix — PTC Mathcad
 * `music(E, N)`.
 *
 * @param E - Square matrix whose columns are the eigenvectors, sorted by decreasing eigenvalue
 * @param N - Number of noise eigenvectors: the last `N` columns of `E`
 * @returns Pseudospectrum at the `floor(n / 2) + 1` frequencies `k / n` cycles per sample, for an
 *   `n`-row matrix `E`
 */
export function music(E: unknown, N: number): number[] {
  const fn = 'music';
  const { shape, re, im } = unwrapComplexND(fn, E);
  if (shape.length !== 2 || shape[0] !== shape[1] || shape[0] === 0) {
    throw notSquareError(`${fn}: E must be a square matrix (got shape [${shape.join(', ')}])`);
  }
  const n = shape[0];
  const count = integerInRange(fn, 'N', N, 1, n);
  if (!re.every(Number.isFinite) || !im.every(Number.isFinite)) {
    throw new RangeError(`${fn}: E must be finite`);
  }
  const vectors = Array.from({ length: count }, (_, k) => {
    const col = n - count + k;
    return {
      re: Float64Array.from({ length: n }, (_, i) => re[i * n + col]),
      im: Float64Array.from({ length: n }, (_, i) => im[i * n + col]),
    };
  });
  const projection = noiseProjection(vectors, new Array<number>(count).fill(1), n);
  return Array.from({ length: Math.floor(n / 2) + 1 }, (_, k) => 1 / projection[k]);
}
