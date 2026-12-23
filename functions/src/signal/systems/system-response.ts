/**
 * LTI system responses, transfer-function / state-space conversions, and
 * simple IIR notch / peak designs (scipy.signal parity for the covered cases).
 *
 * Transfer-function coefficient arrays are highest-power first (scipy order).
 *
 * @packageDocumentation
 */

import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { lfilter, realPolyMul } from '../filters/filter-design.js';
import type { ComplexNumber } from '../transforms/fft.js';
import {
  assertAllocSize,
  numberVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { binaryVectorTransform } from '../../shared/vector-transform.js';
import { checkOptions, positiveNumber } from '../spectral/spectral-options.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { complexDivideParts } from '@danielsimonjr/mathts-core/internal';

type Vec = readonly number[] | Float64Array;

/** Continuous or discrete state-space realisation. */
export interface StateSpace {
  A: number[][];
  B: number[][];
  C: number[][];
  D: number[][];
}

/** Discretisation method for {@link cont2discrete}. */
export type DiscretizeMethod = 'zoh' | 'foh' | 'impulse' | 'bilinear' | 'euler';

/** Second-order-section filter coefficients. */
export interface BiquadCoefficients {
  b: number[];
  a: number[];
}

// ---------------------------------------------------------------------------
// Small dense-matrix helpers (square / rectangular, plain arrays)
// ---------------------------------------------------------------------------

function zeros(r: number, c: number): number[][] {
  return Array.from({ length: r }, () => new Array<number>(c).fill(0));
}

function identity(n: number): number[][] {
  const I = zeros(n, n);
  for (let i = 0; i < n; i++) I[i][i] = 1;
  return I;
}

function matMul(X: number[][], Y: number[][]): number[][] {
  const r = X.length;
  const k = Y.length;
  const c = k > 0 ? Y[0].length : 0;
  const out = zeros(r, c);
  for (let i = 0; i < r; i++) {
    for (let p = 0; p < k; p++) {
      const xip = X[i][p];
      if (xip === 0) continue;
      for (let j = 0; j < c; j++) out[i][j] += xip * Y[p][j];
    }
  }
  return out;
}

function scale(X: number[][], s: number): number[][] {
  return X.map((row) => row.map((v) => v * s));
}

function add(X: number[][], Y: number[][]): number[][] {
  return X.map((row, i) => row.map((v, j) => v + Y[i][j]));
}

/** Gauss-Jordan inverse with partial pivoting. */
function inverse(M: number[][]): number[][] {
  const n = M.length;
  const aug = M.map((row, i) => [...row, ...identity(n)[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[piv][col])) piv = r;
    }
    if (Math.abs(aug[piv][col]) < 1e-300) throw new RangeError('matrix is singular');
    [aug[col], aug[piv]] = [aug[piv], aug[col]];
    const p = aug[col][col];
    for (let j = 0; j < 2 * n; j++) aug[col][j] /= p;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = aug[r][col];
      if (f === 0) continue;
      for (let j = 0; j < 2 * n; j++) aug[r][j] -= f * aug[col][j];
    }
  }
  return aug.map((row) => row.slice(n));
}

/** Matrix exponential by scaling and squaring with a Taylor series. */
function expm(M: number[][]): number[][] {
  const n = M.length;
  let norm = 0;
  for (const row of M)
    norm = Math.max(
      norm,
      row.reduce((s, v) => s + Math.abs(v), 0)
    );
  const s = norm > 0.5 ? Math.ceil(Math.log2(norm / 0.5)) : 0;
  const X = scale(M, 1 / Math.pow(2, s));
  let E = identity(n);
  let term = identity(n);
  for (let k = 1; k <= 24; k++) {
    term = scale(matMul(term, X), 1 / k);
    E = add(E, term);
  }
  for (let i = 0; i < s; i++) E = matMul(E, E);
  return E;
}

// ---------------------------------------------------------------------------
// Responses
// ---------------------------------------------------------------------------

/** Impulse response h[0..n-1] of the filter b / a, using the first matrix coefficient vector's storage and orientation. */
export const impulseResponse = /* @__PURE__ */ binaryVectorTransform(
  'impulseResponse',
  impulseResponseValues,
  'number'
);

function impulseResponseValues(b: Vec, a: Vec, n: number): number[] {
  if (!(a.length > 0 && a[0] !== 0)) throw new RangeError('impulseResponse: a[0] must be nonzero');
  assertAllocSize('impulseResponse', [n]);
  const x = new Array<number>(n).fill(0);
  if (n > 0) x[0] = 1;
  return lfilter(b, a, x);
}

/** Step response y[0..n-1] of the filter b / a, using the first matrix coefficient vector's storage and orientation. */
export const stepResponse = /* @__PURE__ */ binaryVectorTransform(
  'stepResponse',
  stepResponseValues,
  'number'
);

function stepResponseValues(b: Vec, a: Vec, n: number): number[] {
  assertAllocSize('stepResponse', [n]);
  return lfilter(b, a, new Array<number>(n).fill(1));
}

// ---------------------------------------------------------------------------
// State-space <-> transfer function (SISO, controllable canonical form)
// ---------------------------------------------------------------------------

/**
 * Transfer function to controllable canonical state space (SISO), as scipy.signal.tf2ss.
 *
 * @example
 * tf2ss([1], [1, 3, 2]); // A = [[-3, -2], [1, 0]], B = [[1], [0]], C = [[0, 1]], D = [[0]]
 */
export const tf2ss = /* @__PURE__ */ mathTyped('tf2ss', {
  'any, any': transferFunctionToStateSpace,
}) as typeof transferFunctionToStateSpace;

function transferFunctionToStateSpace(b: Vec | VectorMatrix, a: Vec | VectorMatrix): StateSpace {
  const av = numberVector('tf2ss', a);
  const a0 = av[0];
  if (a0 === undefined || a0 === 0)
    throw new RangeError('tf2ss: leading denominator coefficient must be non-zero');
  const an = av.map((v) => v / a0);
  const bn = numberVector('tf2ss', b).map((v) => v / a0);
  const n = an.length - 1;
  if (bn.length > an.length) throw new RangeError('tf2ss: transfer function must be proper');
  if (n === 0) return { A: [], B: [], C: [], D: [[bn[bn.length - 1] ?? 0]] };

  const padded = new Array<number>(an.length - bn.length).fill(0).concat(bn);
  const D = padded[0];
  const A = zeros(n, n);
  const B = zeros(n, 1);
  const C = zeros(1, n);
  for (let j = 0; j < n; j++) A[0][j] = -an[j + 1];
  for (let i = 1; i < n; i++) A[i][i - 1] = 1;
  B[0][0] = 1;
  for (let j = 0; j < n; j++) C[0][j] = padded[j + 1] - D * an[j + 1];
  return { A, B, C, D: [[D]] };
}

/** Characteristic polynomial det(lambda I - M), highest power first (Faddeev-LeVerrier). */
function charPoly(M: number[][]): number[] {
  const n = M.length;
  const c = new Array<number>(n + 1).fill(0);
  c[n] = 1;
  let Mk = zeros(n, n);
  for (let k = 1; k <= n; k++) {
    Mk = add(matMul(M, Mk), scale(identity(n), c[n - k + 1]));
    const AM = matMul(M, Mk);
    let tr = 0;
    for (let i = 0; i < n; i++) tr += AM[i][i];
    c[n - k] = -tr / k;
  }
  return c.slice().reverse();
}

/** Strip leading zeros, keeping at least one coefficient. */
function trimLeading(p: number[]): number[] {
  let k = 0;
  while (k < p.length - 1 && p[k] === 0) k++;
  return p.slice(k);
}

/**
 * State space to transfer function (SISO), as scipy.signal.ss2tf.
 * num is returned without leading zeros.
 */
export function ss2tf(
  AInput: NativeMatrixInput<number[][]>,
  BInput: NativeMatrixInput<number[][]>,
  CInput: NativeMatrixInput<number[][]>,
  DInput: NativeMatrixInput<number[][]>
): { num: number[]; den: number[] } {
  const D: number[][] = nativeMatrixRows(DInput);
  const C: number[][] = nativeMatrixRows(CInput);
  const B: number[][] = nativeMatrixRows(BInput);
  const A: number[][] = nativeMatrixRows(AInput);
  const n = A.length;
  if (B[0]?.length !== 1 || C.length !== 1)
    throw new RangeError('ss2tf: only SISO systems are supported');
  const d = D[0][0];
  if (n === 0) return { num: [d], den: [1] };
  const den = charPoly(A);
  const ABC = A.map((row, i) => row.map((v, j) => v - B[i][0] * C[0][j]));
  const base = charPoly(ABC);
  const num = base.map((v, k) => v + (d - 1) * den[k]);
  return { num: trimLeading(num), den };
}

/**
 * Convert a continuous state-space system to discrete time with sample period dt.
 * Its A, B, C and D fields accept nested arrays or matrices. The result holds numeric rows.
 *
 * - `zoh`: exact zero-order hold, via the exponential of [[A, B], [0, 0]] dt
 * - `bilinear`: Tustin (scipy, alpha = 1/2), with M = (I - A dt/2)^-1:
 *   Ad = M (I + A dt/2), Bd = M B dt, Cd = C M, Dd = D + C Bd / 2
 * - `euler`: forward Euler, Ad = I + A dt, Bd = B dt
 * - `foh`: triangle-hold equivalent (scipy `foh`), exact for inputs that are linear
 *   between samples
 * - `impulse`: impulse-invariant (scipy `impulse`), h[k] = dt h(k dt); needs D = 0
 *
 * `c2d` accepts models and transfer functions and adds `matched` and `prewarp`.
 */
export function cont2discrete(
  sys: { [Key in keyof StateSpace]: NativeMatrixInput<StateSpace[Key]> },
  dt: number,
  method: DiscretizeMethod = 'zoh'
): StateSpace {
  if (!(dt > 0)) throw new RangeError(`cont2discrete: dt must be > 0, got ${dt}`);
  const A = nativeMatrixRows(sys.A);
  const B = nativeMatrixRows(sys.B);
  const C = nativeMatrixRows(sys.C);
  const D = nativeMatrixRows(sys.D);
  const n = A.length;
  const m = n > 0 ? B[0].length : 0;
  let Ad: number[][];
  let Bd: number[][];
  let Cd: number[][] = C.map((row) => row.slice());
  let Dd: number[][] = D.map((row) => row.slice());
  switch (method) {
    case 'zoh': {
      const big = zeros(n + m, n + m);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) big[i][j] = A[i][j] * dt;
        for (let j = 0; j < m; j++) big[i][n + j] = B[i][j] * dt;
      }
      const E = expm(big);
      Ad = E.slice(0, n).map((row) => row.slice(0, n));
      Bd = E.slice(0, n).map((row) => row.slice(n, n + m));
      break;
    }
    case 'bilinear': {
      const inv = inverse(add(identity(n), scale(A, -dt / 2)));
      Ad = matMul(inv, add(identity(n), scale(A, dt / 2)));
      Bd = scale(matMul(inv, B), dt);
      Cd = matMul(C, inv);
      Dd = add(D, scale(matMul(C, Bd), 0.5));
      break;
    }
    case 'euler':
      Ad = add(identity(n), scale(A, dt));
      Bd = scale(B, dt);
      break;
    case 'foh': {
      const big = zeros(n + 2 * m, n + 2 * m);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) big[i][j] = A[i][j] * dt;
        for (let j = 0; j < m; j++) big[i][n + j] = B[i][j] * dt;
      }
      for (let j = 0; j < m; j++) big[n + j][n + m + j] = 1;
      const E = expm(big);
      const step = E.slice(0, n).map((row) => row.slice(n, n + m));
      const ramp = E.slice(0, n).map((row) => row.slice(n + m, n + 2 * m));
      Ad = E.slice(0, n).map((row) => row.slice(0, n));
      Bd = add(add(step, scale(ramp, -1)), matMul(Ad, ramp));
      Dd = add(D, matMul(C, ramp));
      break;
    }
    case 'impulse': {
      if (D.some((row) => row.some((v) => v !== 0))) {
        throw new RangeError('cont2discrete: the impulse method needs a system with D = 0');
      }
      Ad = expm(scale(A, dt));
      Bd = scale(matMul(Ad, B), dt);
      Dd = scale(matMul(C, B), dt);
      break;
    }
    default:
      throw new Error(`cont2discrete: unknown method '${String(method)}'`);
  }
  return {
    A: Ad,
    B: Bd,
    C: Cd,
    D: Dd,
  };
}

// ---------------------------------------------------------------------------
// Notch / peak designs and conversions
// ---------------------------------------------------------------------------

function checkW0Q(w0: number, Q: number, name: string): void {
  if (!(w0 > 0 && w0 < 1)) throw new RangeError(`${name}: w0 must be in (0, 1) (x pi rad/sample)`);
  if (!(Q > 0)) throw new RangeError(`${name}: Q must be > 0`);
}

/** Options of {@link iirNotch} and {@link iirPeak}. */
export interface NotchPeakWidthOptions {
  /**
   * `true` when the second argument is the bandwidth in units of the Nyquist frequency, as in MATLAB
   * `iirnotch(w0, bw)` and `iirpeak(w0, bw)`, and not the quality factor `w0 / bw` (default `false`).
   */
  bandwidth?: boolean;
  /** Attenuation in dB at which the bandwidth is measured (default `10 log10(2)`, the -3 dB width). */
  ab?: number;
}

/** scipy's band-edge parameter: bandwidth `w0 pi / Q` rad at the level `gb` (`1/sqrt(2)`). */
function notchPeakGain(
  fn: string,
  w0: number,
  width: number,
  opts: NotchPeakWidthOptions,
  peak: boolean
): number {
  const o = checkOptions(fn, opts, ['bandwidth', 'ab']);
  if (o.bandwidth !== undefined && typeof o.bandwidth !== 'boolean') {
    throw new TypeError(`${fn}: bandwidth must be a boolean`);
  }
  let gb = Math.SQRT1_2;
  let ratio = Math.sqrt(1 - gb * gb) / gb;
  if (o.ab !== undefined) {
    gb = 10 ** (-positiveNumber(fn, 'ab', o.ab) / 20);
    ratio = Math.sqrt((1 - gb) * (1 + gb)) / gb;
    // For a peak the band is where the gain is above gb, for a notch where it is below.
    if (peak) ratio = 1 / ratio;
  }
  const bw = (o.bandwidth === true ? width : w0 / width) * Math.PI;
  if (o.bandwidth === true && !(width < 1)) {
    throw new RangeError(`${fn}: the bandwidth must be in (0, 1) (got ${width})`);
  }
  return 1 / (1 + ratio * Math.tan(bw / 2));
}

/**
 * Second-order IIR notch at normalised frequency w0 (x pi rad/sample), quality
 * factor Q = w0 / bandwidth (scipy.signal.iirnotch convention: -3 dB bandwidth
 * w0 pi / Q). Zero at w0, unity gain at DC. With `{ bandwidth: true }` the second argument is the
 * bandwidth, as in MATLAB `iirnotch(w0, bw, ab)`.
 */
export function iirNotch(
  w0: number,
  Q: number,
  opts: NotchPeakWidthOptions = {}
): BiquadCoefficients {
  checkW0Q(w0, Q, 'iirNotch');
  const c = Math.cos(Math.PI * w0);
  const gain = notchPeakGain('iirNotch', w0, Q, opts, false);
  return {
    b: [gain, -2 * gain * c, gain],
    a: [1, -2 * gain * c, 2 * gain - 1],
  };
}

/**
 * Second-order IIR peak (band-pass) at w0 (x pi rad/sample), unity gain at w0 and
 * zero gain at DC and Nyquist (scipy.signal.iirpeak convention, Q = w0 / bandwidth).
 */
export function iirPeak(
  w0: number,
  Q: number,
  opts: NotchPeakWidthOptions = {}
): BiquadCoefficients {
  checkW0Q(w0, Q, 'iirPeak');
  const c = Math.cos(Math.PI * w0);
  const gain = notchPeakGain('iirPeak', w0, Q, opts, true);
  return {
    b: [1 - gain, 0, -(1 - gain)],
    a: [1, -2 * gain * c, 2 * gain - 1],
  };
}

/** Roots of a polynomial (highest power first) by Durand-Kerner iteration. */
function polyRoots(coeffs: number[]): ComplexNumber[] {
  const c = trimLeading(coeffs);
  const deg = c.length - 1;
  if (deg < 1) return [];
  const lead = c[0];
  const monic = c.map((v) => v / lead);
  const evalP = (z: ComplexNumber): ComplexNumber => {
    let re = 0;
    let im = 0;
    for (const coef of monic) {
      const nre = re * z.re - im * z.im + coef;
      im = re * z.im + im * z.re;
      re = nre;
    }
    return { re, im };
  };
  let roots: ComplexNumber[] = Array.from({ length: deg }, (_, k) => {
    const base = { re: 0.4, im: 0.9 };
    let p: ComplexNumber = { re: 1, im: 0 };
    for (let i = 0; i <= k; i++)
      p = { re: p.re * base.re - p.im * base.im, im: p.re * base.im + p.im * base.re };
    return p;
  });
  for (let iter = 0; iter < 1000; iter++) {
    let maxStep = 0;
    roots = roots.map((r, i) => {
      let den: ComplexNumber = { re: 1, im: 0 };
      for (let j = 0; j < roots.length; j++) {
        if (j === i) continue;
        const d = { re: r.re - roots[j].re, im: r.im - roots[j].im };
        den = { re: den.re * d.re - den.im * d.im, im: den.re * d.im + den.im * d.re };
      }
      const pv = evalP(r);
      // p(r)/den by the core division, which does not form |den|² (no overflow or underflow).
      const step = { re: 0, im: 0 };
      if (den.re !== 0 || den.im !== 0) complexDivideParts(pv.re, pv.im, den.re, den.im, step);
      maxStep = Math.max(maxStep, Math.hypot(step.re, step.im));
      return { re: r.re - step.re, im: r.im - step.im };
    });
    if (maxStep < 1e-15) break;
  }
  return roots.sort((x, y) => x.re - y.re || x.im - y.im);
}

/**
 * Transfer function to zeros, poles and gain (scipy.signal.tf2zpk). Zeros and
 * poles are sorted by real then imaginary part.
 */
export const tf2zpk = /* @__PURE__ */ mathTyped('tf2zpk', {
  'any, any': transferFunctionToZerosPolesGain,
}) as typeof transferFunctionToZerosPolesGain;

function transferFunctionToZerosPolesGain(
  b: Vec | VectorMatrix,
  a: Vec | VectorMatrix
): { z: ComplexNumber[]; p: ComplexNumber[]; k: number } {
  const bn = trimLeading(numberVector('tf2zpk', b));
  const an = trimLeading(numberVector('tf2zpk', a));
  if (an.length === 0 || an[0] === 0)
    throw new RangeError('tf2zpk: denominator leading coefficient must be non-zero');
  return { z: polyRoots(bn), p: polyRoots(an), k: bn[0] / an[0] };
}

/**
 * Cascade of second-order sections to a single transfer function. Each section
 * is [b0, b1, b2, a0, a1, a2]; the result is not normalised by a0.
 */
export function sos2tf(sos: NativeMatrixInput<ReadonlyArray<readonly number[]>>): {
  b: number[];
  a: number[];
} {
  let b: number[] = [1];
  let a: number[] = [1];
  for (const section of nativeMatrixRows(sos)) {
    if (section.length !== 6) throw new RangeError('sos2tf: each section needs 6 coefficients');
    b = realPolyMul(b, section.slice(0, 3));
    a = realPolyMul(a, section.slice(3, 6));
  }
  return { b, a };
}
