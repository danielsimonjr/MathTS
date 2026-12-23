/**
 * Digital & analog LTI system analysis, responses, predicates, lattice structures,
 * polynomial scaling/stabilization, partial-fraction expansion (`residuez`), and
 * SOS/ZPK/SS conversions & section scaling (Group S of #1696).
 *
 * Matches `scipy.signal` (`freqs`, `freqz_sos`, `residuez`, `tf2sos`, `sos2zpk`,
 * `ss2zpk`) and MATLAB Signal Processing Toolbox (`impz`, `impzlength`, `stepz`,
 * `phasez`, `phasedelay`, `eqtflength`, `filternorm`, `isallpass`, `isfir`,
 * `islinphase`, `isminphase`, `ismaxphase`, `isstable`, `tf2latc`, `latc2tf`,
 * `latcfilt`, `polyscale`, `polystab`, `scaleFilterSections`, `sos2zp`, `sos2ss`,
 * `ss2zp`, `ss2sos`).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import {
  assertAllocSize,
  numberVector,
  vectorMatrixEntries,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { assertLoopOrder } from '../../shared/limits.js';
import { matrixVector } from '../../shared/vector-transform.js';
import { lfilter } from '../filters/filter-design.js';
import {
  cAdd,
  cDiv,
  cMul,
  cSub,
  cplxpair,
  polyFromRoots,
  polyRootsAberth,
  realPolyMul,
  trimLeadingZeros,
  zpk2sosNearest,
  type BaFilter,
  type RealVec,
  type ZpkFilter,
} from '../filters/filter-transforms.js';
import { ss2tf, tf2ss, type StateSpace } from './system-response.js';

/** Complex frequency response result `{ w, h }` (analog or digital). */
export interface SystemFreqResponse {
  /** Evaluation frequencies (rad/s for `freqs`, rad/sample or Hz for `freqz_sos`). */
  w: number[];
  /** Complex frequency response values. */
  h: Complex[];
  /** Uppercase alias for complex frequency response values (`control` compatibility). */
  H?: Complex[];
}

/** Options for {@link freqz_sos}, {@link phasez}, and {@link phasedelay}. */
export interface DigitalResponseOptions {
  /** When `true` or `'whole'`, evaluate over `[0, 2*pi)` (or `[0, fs)`); default `false`. */
  whole?: boolean | 'whole' | 'half';
  /** Sampling frequency in Hz (default `2*pi`, rad/sample). */
  fs?: number;
  /** Include endpoint `pi` (or `2*pi` when `whole`) in uniform grid (default `false`). */
  includeNyquist?: boolean;
}

/** Impulse or step response result `{ h, t }` (MATLAB `impz` / `stepz`). */
export interface TimeResponseResult {
  /** Response samples. */
  h: number[];
  /** Sample times (`[0, 1, ..., n-1]` or `[0/fs, 1/fs, ...]`). */
  t: number[];
}

/** Phase response or phase delay result `{ phi, w }` (MATLAB `phasez` / `phasedelay`). */
export interface PhaseResponseResult {
  /** Unwrapped phase (rad) or phase delay (samples). */
  phi: number[];
  /** Frequencies (rad/sample, or Hz if `fs` provided). */
  w: number[];
}

/** Result of {@link eqtflength}. */
export interface EqTfLengthResult {
  /** Equal-length numerator coefficients. */
  b: number[];
  /** Equal-length denominator coefficients. */
  a: number[];
  /** Effective numerator polynomial order. */
  n: number;
  /** Effective denominator polynomial order. */
  m: number;
}

/** Result of {@link tf2latc}. */
export interface LatticeCoefficients {
  /** Lattice reflection coefficients `k`. */
  k: number[];
  /** Ladder feedforward coefficients `v` (empty for pure FIR lattice). */
  v: number[];
}

/** Result of {@link latcfilt}. */
export interface LatticeFilterResult {
  /** Primary (forward / ladder) output signal. */
  f: number[];
  /** Secondary (backward prediction error) output signal. */
  g: number[];
  /** Final internal delay state. */
  zf: number[];
}

/** Result of {@link residuez}. */
export interface ResidueZResult {
  /** Partial-fraction residues. */
  r: Complex[];
  /** Poles corresponding to `r`. */
  p: Complex[];
  /** Direct polynomial terms in ascending powers of `z^{-1}`. */
  k: number[];
}

/** Options for {@link tf2sos} and {@link ss2sos}. */
export interface SosConvertOptions {
  /** Section ordering: `'up'` (default, poles farthest from unit circle first) or `'down'`. */
  order?: 'up' | 'down';
  /** Optional section scaling norm (`'none'`, `'inf'`, `'two'`, `'one'`). */
  scale?: 'none' | 'inf' | 'two' | 'one';
}

/** Result of {@link scaleFilterSections}. */
export interface ScaledSosResult {
  /** Scaled second-order sections matrix (`nSections x 6`). */
  sos: number[][];
  /** Residual overall scalar gain so `g * prod(sos_scaled) == prod(sos_orig)`. */
  g: number;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Read a vector or a single row/column matrix as numbers (internal). */
export function readVec(fn: string, x: RealVec | VectorMatrix): number[] {
  return numberVector(fn, matrixVector(x) ? vectorMatrixEntries(fn, x) : x);
}

function stripTrailingZeros(arr: readonly number[], tol = 0): number[] {
  let end = arr.length - 1;
  while (end > 0 && Math.abs(arr[end]) <= tol) end--;
  return arr.slice(0, end + 1);
}

/** Evaluate real polynomial `c[0] + c[1] z^{-1} + ...` at `z = e^{jw}` -> `{ re, im }`. */
export function evalDigitalPoly(c: readonly number[], w: number): { re: number; im: number } {
  let re = 0;
  let im = 0;
  for (let k = 0; k < c.length; k++) {
    const ck = c[k];
    if (ck === 0) continue;
    const angle = -k * w;
    re += ck * Math.cos(angle);
    im += ck * Math.sin(angle);
  }
  return { re, im };
}

/** Evaluate `H(e^{jw}) = B(e^{jw}) / A(e^{jw})` as a `Complex`. */
function evalDigitalH(b: readonly number[], a: readonly number[], w: number): Complex {
  const num = evalDigitalPoly(b, w);
  const den = evalDigitalPoly(a, w);
  return cDiv(new Complex(num.re, num.im), new Complex(den.re, den.im));
}

/** Resolve the `worN`, `whole` and `fs` arguments of a digital response (internal). */
export function resolveDigitalFreqGrid(
  fn: string,
  worN: number | RealVec | undefined,
  opts: DigitalResponseOptions | undefined
): { omega: number[]; wOut: number[] } {
  const wholeRaw = opts?.whole;
  const whole = wholeRaw === true || wholeRaw === 'whole';
  if (
    wholeRaw !== undefined &&
    wholeRaw !== true &&
    wholeRaw !== false &&
    wholeRaw !== 'whole' &&
    wholeRaw !== 'half'
  ) {
    throw new TypeError(`${fn}: whole must be boolean, 'whole', or 'half'`);
  }
  const fs = opts?.fs;
  if (fs !== undefined && (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0))) {
    throw new RangeError(`${fn}: fs must be a positive finite number (got ${fs})`);
  }
  const includeNyquist = opts?.includeNyquist ?? false;
  const last = whole ? 2 * Math.PI : Math.PI;

  if (worN === undefined || typeof worN === 'number') {
    const n = worN ?? 512;
    if (!Number.isInteger(n) || n < 0) {
      throw new RangeError(`${fn}: worN must be a non-negative integer (got ${n})`);
    }
    assertAllocSize(fn, [n]);
    const denom = includeNyquist && n > 1 ? n - 1 : n;
    const omega = Array.from({ length: n }, (_, i) => (i / denom) * last);
    const wOut = fs === undefined ? omega : omega.map((v) => (v * fs) / (2 * Math.PI));
    return { omega, wOut };
  }

  const wIn = numberVector(fn, worN);
  const omega = fs === undefined ? wIn : wIn.map((f) => (2 * Math.PI * f) / fs);
  return { omega, wOut: wIn };
}

/** Continuous unwrap of phase array (matching `numpy.unwrap`). */
function unwrapAngles(phases: readonly number[]): number[] {
  const n = phases.length;
  if (n === 0) return [];
  const out = new Array<number>(n);
  out[0] = phases[0];
  let offset = 0;
  for (let i = 1; i < n; i++) {
    let diff = phases[i] - phases[i - 1];
    while (diff > Math.PI) {
      diff -= 2 * Math.PI;
      offset -= 2 * Math.PI;
    }
    while (diff < -Math.PI) {
      diff += 2 * Math.PI;
      offset += 2 * Math.PI;
    }
    out[i] = phases[i] + offset;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Frequency responses: `freqs`, `freqz_sos`
// ---------------------------------------------------------------------------

/** Evaluate analog polynomial `c[0] s^d + ... + c[d]` at `s = j * w`. */
function evalAnalogPoly(c: readonly number[], w: number): Complex {
  // Horner in s = j*w: (re, im) * (0, w) = (-im * w, re * w).
  let re = 0;
  let im = 0;
  for (let i = 0; i < c.length; i++) {
    const nre = -im * w + c[i];
    const nim = re * w;
    re = nre;
    im = nim;
  }
  return new Complex(re, im);
}

function roundHalfToEven(x: number): number {
  const f = Math.floor(x);
  const diff = x - f;
  if (Math.abs(diff - 0.5) < 1e-12) {
    return f % 2 === 0 ? f : f + 1;
  }
  return Math.round(x);
}

/**
 * The logarithmic grid of `scipy.signal.findfreqs` that spans the zeros `tz` and poles `ep` of
 * an analog system (internal: {@link freqs}, `findfreqs` and `freqsZpk` share it).
 */
export function logFrequencyGrid(
  tz: readonly Complex[],
  ep: readonly Complex[],
  n: number
): number[] {
  const poles = ep.length === 0 ? [new Complex(-1000, 0)] : ep;
  const ez = poles
    .filter((p) => p.im >= 0)
    .concat(tz.filter((z) => Math.hypot(z.re, z.im) < 1e5 && z.im >= 0));
  if (ez.length === 0) {
    throw new RangeError('findfreqs: the system has no pole or zero in the upper half-plane');
  }
  let maxVal = -Infinity;
  let minVal = Infinity;
  for (const r of ez) {
    const integ = Math.hypot(r.re, r.im) < 1e-10 ? 1 : 0;
    maxVal = Math.max(maxVal, 3 * Math.abs(r.re + integ) + 1.5 * r.im);
    minVal = Math.min(minVal, Math.abs(r.re + integ) + 2 * r.im);
  }
  const hfreq = roundHalfToEven(Math.log10(maxVal) + 0.5);
  const lfreq = roundHalfToEven(Math.log10(0.1 * minVal) - 0.5);
  if (n === 1) return [Math.pow(10, lfreq)];
  return Array.from({ length: n }, (_, i) => Math.pow(10, lfreq + ((hfreq - lfreq) * i) / (n - 1)));
}

/**
 * Analog filter frequency response `H(jw) = B(jw) / A(jw)`, matching
 * `scipy.signal.freqs(b, a, worN=200)` and MATLAB `freqs`.
 *
 * When `worN` is omitted or an integer `N` (default `200`), automatically chooses
 * a logarithmic grid spanning the poles and zeros of `b/a` (matching SciPy's
 * `findfreqs`). When `worN` is a frequency array, evaluates at those angular
 * frequencies `w` (rad/s).
 *
 * @param b - Analog numerator coefficients (highest power of `s` first)
 * @param a - Analog denominator coefficients (highest power of `s` first)
 * @param worN - Number of points (default `200`) or array of angular frequencies (rad/s)
 * @returns `{ w, h }` with frequencies `w` and complex response `h`
 */
export function freqs(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix,
  worN: number | RealVec = 200
): SystemFreqResponse & { H: Complex[] } {
  const bv = readVec('freqs', b);
  const av = readVec('freqs', a);
  if (av.length === 0 || av.every((v) => v === 0)) {
    throw new RangeError('freqs: denominator a must be non-empty and non-zero');
  }

  let w: number[];
  if (typeof worN === 'number') {
    if (!Number.isInteger(worN) || worN < 0) {
      throw new RangeError(`freqs: worN must be a non-negative integer (got ${worN})`);
    }
    assertAllocSize('freqs', [worN]);
    if (worN === 0) return { w: [], h: [], H: [] };
    w = logFrequencyGrid(polyRootsAberth(bv), polyRootsAberth(av), worN);
  } else {
    w = numberVector('freqs', worN);
  }

  const h = w.map((omega) => cDiv(evalAnalogPoly(bv, omega), evalAnalogPoly(av, omega)));
  return { w, h, H: h };
}

/**
 * Frequency response of a digital filter in second-order sections format,
 * matching `scipy.signal.freqz_sos(sos, worN=512, whole=False, fs=2*pi)`.
 *
 * @param sosInput - `nSections x 6` array or Matrix of `[b0, b1, b2, a0, a1, a2]` rows
 * @param worN - Number of frequency bins (default `512`) or explicit frequency array
 * @param optsOrWhole - Optional `{ whole?, fs?, includeNyquist? }` or boolean/`'whole'`/`'half'`
 * @param fsArg - Optional sampling frequency when 3rd arg is `whole`
 * @returns `{ w, h }`
 */
export function freqz_sos(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  worN?: number | RealVec,
  optsOrWhole?: DigitalResponseOptions | boolean | 'whole' | 'half',
  fsArg?: number
): SystemFreqResponse {
  const sos: readonly (readonly number[])[] = nativeMatrixRows(sosInput);
  for (const sec of sos) {
    if (sec.length !== 6) {
      throw new RangeError('freqz_sos: each section must have 6 coefficients [b0,b1,b2,a0,a1,a2]');
    }
    if (sec[3] === 0) throw new RangeError('freqz_sos: section a0 must be non-zero');
  }
  const opts: DigitalResponseOptions =
    typeof optsOrWhole === 'object' && optsOrWhole !== null
      ? optsOrWhole
      : { whole: optsOrWhole, fs: fsArg };
  const { omega, wOut } = resolveDigitalFreqGrid('freqz_sos', worN, opts);

  const h = omega.map((w) => {
    let acc = new Complex(1, 0);
    const c1 = Math.cos(-w);
    const s1 = Math.sin(-w);
    const c2 = Math.cos(-2 * w);
    const s2 = Math.sin(-2 * w);
    for (const sec of sos) {
      const num = new Complex(sec[0] + sec[1] * c1 + sec[2] * c2, sec[1] * s1 + sec[2] * s2);
      const den = new Complex(sec[3] + sec[4] * c1 + sec[5] * c2, sec[4] * s1 + sec[5] * s2);
      acc = cMul(acc, cDiv(num, den));
    }
    return acc;
  });
  return { w: wOut, h };
}

/**
 * Legacy SciPy name of {@link freqz_sos} (`scipy.signal.sosfreqz`); both names are one function.
 */
export const sosfreqz = freqz_sos;

// ---------------------------------------------------------------------------
// Time responses & effective length: `impzlength`, `impz`, `stepz`
// ---------------------------------------------------------------------------

/**
 * Estimate the effective impulse response length of a digital filter `(b, a)`
 * or SOS matrix, matching MATLAB `impzlength(b, a, tol)`.
 *
 * @param bOrSos - Numerator vector `b` or `nSections x 6` SOS matrix
 * @param a - Optional denominator vector `a` (default `[1]`)
 * @param tol - Decay tolerance for IIR filters (default `5e-5`)
 * @returns Positive integer impulse-response length
 */
export function impzlength(
  bOrSos: RealVec | VectorMatrix | readonly (readonly number[])[],
  a: RealVec | VectorMatrix = [1],
  tol = 5e-5
): number {
  if (typeof tol !== 'number' || !Number.isFinite(tol) || !(tol > 0 && tol < 1)) {
    throw new RangeError(`impzlength: tol must lie in (0, 1) (got ${tol})`);
  }

  // SOS matrix input: compute max per-section decay length.
  if (Array.isArray(bOrSos) && bOrSos.length > 0 && Array.isArray(bOrSos[0])) {
    const sos = bOrSos as readonly (readonly number[])[];
    let maxLen = 1;
    for (const sec of sos) {
      if (sec.length !== 6) throw new RangeError('impzlength: each SOS row must have 6 entries');
      const secLen = impzlength(sec.slice(0, 3), sec.slice(3, 6), tol);
      if (secLen > maxLen) maxLen = secLen;
    }
    return maxLen;
  }

  const bv = readVec('impzlength', bOrSos as RealVec | VectorMatrix);
  const av = stripTrailingZeros(readVec('impzlength', a));
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('impzlength: denominator a must be non-empty with a[0] !== 0');
  }
  if (av.length === 1) {
    return Math.max(bv.length, 1);
  }

  const poles = polyRootsAberth(av);
  if (poles.length === 0) return Math.max(bv.length, 1);
  const radii = poles.map((p) => Math.hypot(p.re, p.im));
  const maxR = Math.max(...radii);
  if (maxR < 1e-12) return Math.max(bv.length, av.length, 1);
  if (maxR >= 1 - 1e-12) {
    // Marginally stable or unstable: estimate damped/oscillatory cycle count, bounded.
    const unitPoles = poles.filter((p) => Math.abs(Math.hypot(p.re, p.im) - 1) < 1e-5);
    if (unitPoles.length > 0 && maxR <= 1 + 1e-5) {
      const angles = unitPoles
        .map((p) => Math.abs(Math.atan2(p.im, p.re)))
        .filter((th) => th > 1e-6);
      const period = angles.length > 0 ? Math.ceil((2 * Math.PI) / Math.min(...angles)) : 10;
      return Math.min(10000, Math.max(5 * period, bv.length, av.length, 50));
    }
    return Math.max(bv.length, av.length, 50);
  }

  // Stable IIR: time for r^n to decay below tol (boosted for repeated near-max poles).
  const mult = radii.filter((r) => Math.abs(r - maxR) < 1e-3).length;
  let est = Math.ceil((Math.log(tol) / Math.log(maxR)) * (1 + 0.1 * Math.max(0, mult - 1)));
  // Ensure at least one full cycle of the dominant oscillatory pole.
  const domPole = poles.reduce((best, p) =>
    Math.hypot(p.re, p.im) > Math.hypot(best.re, best.im) ? p : best
  );
  const domAngle = Math.abs(Math.atan2(domPole.im, domPole.re));
  if (domAngle > 1e-4) {
    const period = Math.ceil((2 * Math.PI) / domAngle);
    est = Math.max(est, period);
  }
  return Math.min(100000, Math.max(est, bv.length, av.length, 1));
}

/**
 * Impulse response of a digital filter `(b, a)`, matching MATLAB `impz(b, a, n, fs)`.
 *
 * When `n` is omitted, chooses length automatically via {@link impzlength}.
 *
 * @param b - Numerator coefficients
 * @param a - Denominator coefficients (default `[1]`)
 * @param n - Optional number of samples
 * @param fs - Optional sampling frequency in Hz (default `1`, returning sample indices)
 * @returns `{ h, t }`
 */
export function impz(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix = [1],
  n?: number,
  fs?: number
): TimeResponseResult {
  const bv = readVec('impz', b);
  const av = readVec('impz', a);
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('impz: denominator a must be non-empty with a[0] !== 0');
  }
  if (fs !== undefined && (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0))) {
    throw new RangeError(`impz: fs must be a positive finite number (got ${fs})`);
  }
  const len = n ?? impzlength(bv, av);
  if (!Number.isInteger(len) || len < 0) {
    throw new RangeError(`impz: n must be a non-negative integer (got ${len})`);
  }
  assertAllocSize('impz', [len]);
  if (len === 0) return { h: [], t: [] };
  const impulse = new Array<number>(len).fill(0);
  impulse[0] = 1;
  const h = lfilter(bv, av, impulse);
  const t = Array.from({ length: len }, (_, k) => (fs === undefined ? k : k / fs));
  return { h, t };
}

/**
 * Step response of a digital filter `(b, a)`, matching MATLAB `stepz(b, a, n, fs)`.
 *
 * When `n` is omitted, chooses length automatically via {@link impzlength}.
 *
 * @param b - Numerator coefficients
 * @param a - Denominator coefficients (default `[1]`)
 * @param n - Optional number of samples
 * @param fs - Optional sampling frequency in Hz (default `1`, returning sample indices)
 * @returns `{ h, t }`
 */
export function stepz(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix = [1],
  n?: number,
  fs?: number
): TimeResponseResult {
  const bv = readVec('stepz', b);
  const av = readVec('stepz', a);
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('stepz: denominator a must be non-empty with a[0] !== 0');
  }
  if (fs !== undefined && (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0))) {
    throw new RangeError(`stepz: fs must be a positive finite number (got ${fs})`);
  }
  const len = n ?? impzlength(bv, av);
  if (!Number.isInteger(len) || len < 0) {
    throw new RangeError(`stepz: n must be a non-negative integer (got ${len})`);
  }
  assertAllocSize('stepz', [len]);
  if (len === 0) return { h: [], t: [] };
  const step = new Array<number>(len).fill(1);
  const h = lfilter(bv, av, step);
  const t = Array.from({ length: len }, (_, k) => (fs === undefined ? k : k / fs));
  return { h, t };
}

// ---------------------------------------------------------------------------
// Phase response & phase delay: `phasez`, `phasedelay`
// ---------------------------------------------------------------------------

/**
 * Continuous unwrapped phase response of a digital filter, matching MATLAB `phasez`.
 *
 * @param b - Numerator coefficients
 * @param a - Denominator coefficients (default `[1]`)
 * @param worN - Number of frequency bins (default `512`) or frequency vector
 * @param opts - Optional `{ whole?, fs?, includeNyquist? }`
 * @returns `{ phi, w }` where `phi` is unwrapped phase in radians
 */
export function phasez(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix = [1],
  worN: number | RealVec = 512,
  opts?: DigitalResponseOptions
): PhaseResponseResult {
  const bv = readVec('phasez', b);
  const av = readVec('phasez', a);
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('phasez: denominator a must be non-empty with a[0] !== 0');
  }
  const { omega, wOut } = resolveDigitalFreqGrid('phasez', worN, opts);
  const raw = omega.map((w) => {
    const h = evalDigitalH(bv, av, w);
    return Math.atan2(h.im, h.re);
  });
  return { phi: unwrapAngles(raw), w: wOut };
}

/** Exact group delay at `w = 0` via derivative formula (for `phasedelay` L'Hôpital limit). */
function groupDelayAtZero(b: readonly number[], a: readonly number[]): number {
  let b0 = 0;
  let db0 = 0;
  for (let k = 0; k < b.length; k++) {
    b0 += b[k];
    db0 += k * b[k];
  }
  let a0 = 0;
  let da0 = 0;
  for (let k = 0; k < a.length; k++) {
    a0 += a[k];
    da0 += k * a[k];
  }
  if (Math.abs(b0) < 1e-14 || Math.abs(a0) < 1e-14) return NaN;
  return db0 / b0 - da0 / a0;
}

/**
 * Phase delay `-phi(w) / w` of a digital filter (in samples), matching MATLAB `phasedelay`.
 *
 * At `w = 0`, evaluates the continuous L'Hôpital limit (equal to the DC group delay
 * when DC gain is positive).
 *
 * @param b - Numerator coefficients
 * @param a - Denominator coefficients (default `[1]`)
 * @param worN - Number of frequency bins (default `512`) or frequency vector
 * @param opts - Optional `{ whole?, fs?, includeNyquist? }`
 * @returns `{ phi, w }` where `phi` is the phase delay in samples
 */
export function phasedelay(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix = [1],
  worN: number | RealVec = 512,
  opts?: DigitalResponseOptions
): PhaseResponseResult {
  const bv = readVec('phasedelay', b);
  const av = readVec('phasedelay', a);
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('phasedelay: denominator a must be non-empty with a[0] !== 0');
  }
  const { omega, wOut } = resolveDigitalFreqGrid('phasedelay', worN, opts);
  const raw = omega.map((w) => {
    const h = evalDigitalH(bv, av, w);
    return Math.atan2(h.im, h.re);
  });
  const unwrapped = unwrapAngles(raw);
  const dcDelay = groupDelayAtZero(bv, av);

  const delay = omega.map((w, i) => {
    if (Math.abs(w) < 1e-14) {
      return Math.abs(unwrapped[i]) < 1e-12 ? dcDelay : -unwrapped[i] / w;
    }
    return -unwrapped[i] / w;
  });
  return { phi: delay, w: wOut };
}

// ---------------------------------------------------------------------------
// Transfer-function utilities, predicates, and norms
// ---------------------------------------------------------------------------

/**
 * Pad numerator `b` and denominator `a` with trailing zeros to equal length and
 * strip common trailing zeros, matching MATLAB `eqtflength(b, a)`.
 *
 * @param b - Numerator coefficients
 * @param a - Denominator coefficients
 * @returns `{ b, a, n, m }` where `n` and `m` are effective numerator/denominator orders
 */
export function eqtflength(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix): EqTfLengthResult {
  const bv = readVec('eqtflength', b);
  const av = readVec('eqtflength', a);
  if (bv.length === 0 || av.length === 0) {
    throw new RangeError('eqtflength: b and a must be non-empty');
  }
  const maxLen = Math.max(bv.length, av.length);
  const bPad = Array.from({ length: maxLen }, (_, i) => (i < bv.length ? bv[i] : 0));
  const aPad = Array.from({ length: maxLen }, (_, i) => (i < av.length ? av[i] : 0));

  let end = maxLen - 1;
  while (end > 0 && bPad[end] === 0 && aPad[end] === 0) end--;

  const bOut = bPad.slice(0, end + 1);
  const aOut = aPad.slice(0, end + 1);

  let n = bOut.length - 1;
  while (n > 0 && bOut[n] === 0) n--;
  let m = aOut.length - 1;
  while (m > 0 && aOut[m] === 0) m--;
  return { b: bOut, a: aOut, n, m };
}

/**
 * Check whether a digital filter `(b, a)` is FIR (all poles at origin), matching
 * MATLAB `isfir(b, a)`.
 */
export function isfir(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1]): boolean {
  void readVec('isfir', b);
  const av = stripTrailingZeros(readVec('isfir', a));
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('isfir: denominator a must be non-empty with a[0] !== 0');
  }
  return av.length === 1;
}

/**
 * Check whether a digital filter `(b, a)` is BIBO stable (all poles strictly inside
 * the unit circle `|p| < 1`), matching MATLAB `isstable(b, a)`.
 */
export function isstable(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1]): boolean {
  const bv = readVec('isstable', b);
  const av = stripTrailingZeros(readVec('isstable', a));
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('isstable: denominator a must be non-empty with a[0] !== 0');
  }
  if (bv.some((v) => !Number.isFinite(v)) || av.some((v) => !Number.isFinite(v))) return false;
  if (av.length === 1) return true;
  const poles = polyRootsAberth(av);
  return poles.every((p) => Math.hypot(p.re, p.im) < 1 - 1e-12);
}

/**
 * Check whether a digital filter `(b, a)` is all-pass (constant magnitude response
 * across all frequencies), matching MATLAB `isallpass(b, a, tol)`.
 */
export function isallpass(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix = [1],
  tol = Math.pow(Number.EPSILON, 2 / 3)
): boolean {
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`isallpass: tol must be non-negative and finite (got ${tol})`);
  }
  const bv = readVec('isallpass', b);
  const av = stripTrailingZeros(readVec('isallpass', a));
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('isallpass: denominator a must be non-empty with a[0] !== 0');
  }
  // Exact algebraic all-pass criterion: |H(e^{jw})|^2 === c > 0 for all w
  // iff B(z)B(z^{-1}) === c * A(z)A(z^{-1}), i.e., autocorr(b)[k] === c * autocorr(a)[k] for all k >= 0.
  const maxLag = Math.max(bv.length, av.length) - 1;
  const ac = (v: readonly number[], lag: number): number => {
    let s = 0;
    for (let i = 0; i + lag < v.length; i++) s += v[i] * v[i + lag];
    return s;
  };
  const rB0 = ac(bv, 0);
  const rA0 = ac(av, 0);
  if (!(rB0 > 0) || !(rA0 > 0)) return false;
  const c = rB0 / rA0;
  const scale = Math.max(rB0, 1);
  for (let lag = 1; lag <= maxLag; lag++) {
    const rBk = ac(bv, lag);
    const rAk = ac(av, lag);
    if (Math.abs(rBk - c * rAk) > tol * scale) return false;
  }
  return true;
}

/**
 * Check whether a digital filter `(b, a)` has linear phase, matching MATLAB
 * `islinphase(b, a, tol)`.
 */
export function islinphase(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix = [1],
  tol = Math.pow(Number.EPSILON, 2 / 3)
): boolean {
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`islinphase: tol must be non-negative and finite (got ${tol})`);
  }
  const bv = readVec('islinphase', b);
  const av = stripTrailingZeros(readVec('islinphase', a));
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('islinphase: denominator a must be non-empty with a[0] !== 0');
  }
  if (av.length > 1) return false; // Non-trivial causal IIR filters are not linear phase.

  let start = 0;
  let end = bv.length - 1;
  while (start <= end && Math.abs(bv[start]) <= tol) start++;
  while (end >= start && Math.abs(bv[end]) <= tol) end--;
  if (start > end) return true; // zero filter
  const core = bv.slice(start, end + 1);
  const maxMag = Math.max(...core.map(Math.abs), 1);
  const L = core.length;
  let sym = true;
  let anti = true;
  for (let i = 0; i < L; i++) {
    if (Math.abs(core[i] - core[L - 1 - i]) > tol * maxMag) sym = false;
    if (Math.abs(core[i] + core[L - 1 - i]) > tol * maxMag) anti = false;
  }
  return sym || anti;
}

/**
 * Check whether a digital filter `(b, a)` is minimum phase (causal, stable, with
 * all zeros inside or on the unit circle and no pure leading delay), matching
 * MATLAB `isminphase(b, a, tol)`.
 */
export function isminphase(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix = [1],
  tol = Math.pow(Number.EPSILON, 2 / 3)
): boolean {
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`isminphase: tol must be non-negative and finite (got ${tol})`);
  }
  const bv = readVec('isminphase', b);
  const av = stripTrailingZeros(readVec('isminphase', a));
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('isminphase: denominator a must be non-empty with a[0] !== 0');
  }
  if (!isstable(bv, av)) return false;
  if (bv.length === 0 || Math.abs(bv[0]) <= tol) return false; // leading delay / zero filter
  const bTrim = stripTrailingZeros(bv, tol);
  const zeros = polyRootsAberth(bTrim);
  return zeros.every((z) => Math.hypot(z.re, z.im) <= 1 + tol);
}

/**
 * Check whether a digital filter `(b, a)` is maximum phase (stable, with all zeros
 * outside or on the unit circle and no zeros at `z = 0`), matching MATLAB `ismaxphase`.
 */
export function ismaxphase(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix = [1],
  tol = Math.pow(Number.EPSILON, 2 / 3)
): boolean {
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`ismaxphase: tol must be non-negative and finite (got ${tol})`);
  }
  const bv = readVec('ismaxphase', b);
  const av = stripTrailingZeros(readVec('ismaxphase', a));
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('ismaxphase: denominator a must be non-empty with a[0] !== 0');
  }
  if (!isstable(bv, av)) return false;
  if (bv.length === 0 || bv.every((v) => Math.abs(v) <= tol)) return false;
  // Trailing zero in b corresponds to a zero at z = 0 (strictly inside unit circle).
  if (bv.length > 1 && Math.abs(bv[bv.length - 1]) <= tol) return false;
  const bTrim = trimLeadingZeros(bv);
  const zeros = polyRootsAberth(bTrim);
  return zeros.every((z) => Math.hypot(z.re, z.im) >= 1 - tol);
}

/**
 * Compute the `L2` or `Linf` norm of a digital filter `(b, a)`, matching MATLAB
 * `filternorm(b, a, pnorm, tol)`.
 *
 * Uses the exact Astrom-Jury-Agniel lattice-ladder Parseval identity for `pnorm = 2`
 * (machine-precision `O(N^2)`), and dense grid + golden-section peak refinement
 * for `pnorm = Infinity` (`'inf'`).
 *
 * @param b - Numerator coefficients
 * @param a - Denominator coefficients (default `[1]`)
 * @param pnorm - Norm type: `2` (default) or `Infinity` / `'inf'`
 * @param tol - Convergence tolerance for `Linf` refinement (default `1e-8`)
 * @returns Non-negative filter norm (`Infinity` if unstable)
 */
export function filternorm(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix = [1],
  pnorm: 2 | number | 'inf' | 'Inf' = 2,
  tol = 1e-8
): number {
  const bv = readVec('filternorm', b);
  const av = stripTrailingZeros(readVec('filternorm', a));
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('filternorm: denominator a must be non-empty with a[0] !== 0');
  }
  const isInf = pnorm === Infinity || pnorm === 'inf' || pnorm === 'Inf';
  if (pnorm !== 2 && !isInf) {
    throw new RangeError(`filternorm: pnorm must be 2 or Infinity/'inf' (got ${String(pnorm)})`);
  }
  if (!isstable(bv, av)) return Infinity;

  if (!isInf) {
    // L2 norm.
    if (av.length === 1) {
      let s = 0;
      const invA0 = 1 / av[0];
      for (const v of bv) {
        const x = v * invA0;
        s += x * x;
      }
      return Math.sqrt(s);
    }
    // Exact Astrom-Jury-Agniel Parseval identity via Schur-Cohn lattice-ladder:
    // ||H||_2^2 = sum_{m=0}^M v[m]^2 / prod_{j=m}^{M-1} (1 - k[j]^2).
    const { k, v } = tf2latc(bv, av);
    const M = k.length;
    let prod = 1;
    let normSq = 0;
    for (let m = M; m >= 0; m--) {
      if (m < M) prod *= 1 - k[m] * k[m];
      if (prod <= 0) return Infinity;
      normSq += (v[m] * v[m]) / prod;
    }
    return Math.sqrt(Math.max(0, normSq));
  }

  // L-infinity norm: dense grid search + golden-section refinement on local maxima.
  const nGrid = 4096;
  const mags = new Float64Array(nGrid + 1);
  const evalMag = (w: number): number => {
    const h = evalDigitalH(bv, av, w);
    return Math.hypot(h.re, h.im);
  };
  let bestVal = 0;
  for (let i = 0; i <= nGrid; i++) {
    const m = evalMag((i * Math.PI) / nGrid);
    mags[i] = m;
    if (m > bestVal) bestVal = m;
  }

  // Refine local maxima (including endpoints 0 and pi) via golden-section search.
  const phi = 0.5 * (Math.sqrt(5) - 1);
  const candidates: number[] = [0, nGrid];
  for (let i = 1; i < nGrid; i++) {
    if (mags[i] >= mags[i - 1] && mags[i] >= mags[i + 1] && mags[i] >= 0.9 * bestVal) {
      candidates.push(i);
    }
  }
  const dw = Math.PI / nGrid;
  for (const idx of candidates) {
    let lo = Math.max(0, (idx - 1) * dw);
    let hi = Math.min(Math.PI, (idx + 1) * dw);
    let x1 = hi - phi * (hi - lo);
    let x2 = lo + phi * (hi - lo);
    let f1 = evalMag(x1);
    let f2 = evalMag(x2);
    for (let iter = 0; iter < 60 && hi - lo > tol; iter++) {
      if (f1 < f2) {
        lo = x1;
        x1 = x2;
        f1 = f2;
        x2 = lo + phi * (hi - lo);
        f2 = evalMag(x2);
      } else {
        hi = x2;
        x2 = x1;
        f2 = f1;
        x1 = hi - phi * (hi - lo);
        f1 = evalMag(x1);
      }
    }
    const peak = Math.max(f1, f2, evalMag(0.5 * (lo + hi)));
    if (peak > bestVal) bestVal = peak;
  }
  return bestVal;
}

// ---------------------------------------------------------------------------
// Lattice structures: `tf2latc`, `latc2tf`, `latcfilt`
// ---------------------------------------------------------------------------

/**
 * Convert direct-form FIR or IIR transfer function `(b, a)` to lattice /
 * lattice-ladder reflection and ladder coefficients `{ k, v }`, matching
 * MATLAB `tf2latc(b, a)`.
 *
 * - Single argument `tf2latc(b)` (or `a = [1]`): FIR lattice `{ k, v: [] }` (normalized by `b[0]`).
 * - Two arguments `tf2latc(b, a)`: IIR lattice-ladder `{ k, v }` such that
 *   `latc2tf(k, v)` reproduces `{ b: b/a[0], a: a/a[0] }`.
 *
 * @param b - Numerator coefficients
 * @param a - Optional denominator coefficients
 * @returns `{ k, v }` reflection and ladder coefficients
 */
export function tf2latc(
  b: RealVec | VectorMatrix,
  a?: RealVec | VectorMatrix
): LatticeCoefficients {
  const bv = readVec('tf2latc', b);
  if (bv.length === 0) throw new RangeError('tf2latc: b must be non-empty');

  if (a === undefined) {
    // Pure FIR lattice via Schur-Cohn step-down on b / b[0].
    if (bv[0] === 0) throw new RangeError('tf2latc: leading coefficient b[0] must be non-zero');
    let am = bv.map((v) => v / bv[0]);
    const M = am.length - 1;
    const k = new Array<number>(M).fill(0);
    for (let m = M; m >= 1; m--) {
      const km = am[m];
      k[m - 1] = km;
      const denom = 1 - km * km;
      if (Math.abs(denom) < 1e-14) {
        // Unit-circle root in FIR lattice: remaining lower-order coeffs determined by derivative.
        const next = new Array<number>(m);
        for (let j = 0; j < m; j++) next[j] = ((m - j) / m) * am[j];
        am = next;
      } else {
        const next = new Array<number>(m);
        for (let j = 0; j < m; j++) next[j] = (am[j] - km * am[m - j]) / denom;
        am = next;
      }
    }
    return { k, v: [] };
  }

  const av = readVec('tf2latc', a);
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('tf2latc: denominator a must be non-empty with a[0] !== 0');
  }
  const a0 = av[0];
  const M = Math.max(av.length, bv.length) - 1;
  let am = Array.from({ length: M + 1 }, (_, i) => (i < av.length ? av[i] / a0 : 0));
  let cm = Array.from({ length: M + 1 }, (_, i) => (i < bv.length ? bv[i] / a0 : 0));

  const k = new Array<number>(M).fill(0);
  const v = new Array<number>(M + 1).fill(0);
  for (let m = M; m >= 1; m--) {
    v[m] = cm[m];
    const nextC = new Array<number>(m);
    for (let j = 0; j < m; j++) nextC[j] = cm[j] - v[m] * am[m - j];
    cm = nextC;

    const km = am[m];
    k[m - 1] = km;
    const denom = 1 - km * km;
    if (Math.abs(denom) < 1e-14) {
      throw new RangeError('tf2latc: denominator has a pole on the unit circle (|k| = 1)');
    }
    const nextA = new Array<number>(m);
    for (let j = 0; j < m; j++) nextA[j] = (am[j] - km * am[m - j]) / denom;
    am = nextA;
  }
  v[0] = cm[0];
  return { k, v };
}

/**
 * Convert lattice / lattice-ladder coefficients `(k, v?)` back to direct-form
 * transfer function `{ b, a }`, matching MATLAB `latc2tf(k, v)` / `latc2tf(k, type)`.
 *
 * @param k - Lattice reflection coefficients
 * @param vOrType - Optional ladder coefficients `v`, or `'fir'` / `'min'` / `'max'` / `'allpole'` / `'iir'`
 * @returns `{ b, a }`
 */
export function latc2tf(
  k: RealVec | VectorMatrix,
  vOrType?: RealVec | VectorMatrix | 'fir' | 'min' | 'max' | 'allpole' | 'allpass' | 'iir'
): BaFilter {
  const kv = readVec('latc2tf', k);
  const M = kv.length;

  // Step-up Levinson recursion: store A_0, A_1, ..., A_M for ladder reconstruction.
  const polys: number[][] = [[1]];
  for (let m = 1; m <= M; m++) {
    const prev = polys[m - 1];
    const km = kv[m - 1];
    const next = new Array<number>(m + 1);
    next[0] = 1;
    for (let j = 1; j < m; j++) next[j] = prev[j] + km * prev[m - j];
    next[m] = km;
    polys.push(next);
  }
  const aM = polys[M];

  if (vOrType === undefined || vOrType === 'fir' || vOrType === 'min') {
    return { b: aM.slice(), a: [1] };
  }
  if (vOrType === 'max') {
    return { b: aM.slice().reverse(), a: [1] };
  }
  if (vOrType === 'allpass') {
    return { b: aM.slice().reverse(), a: aM.slice() };
  }
  if (vOrType === 'allpole' || vOrType === 'iir') {
    return { b: [1], a: aM.slice() };
  }

  const vv = readVec('latc2tf', vOrType);
  const len = Math.max(M + 1, vv.length);
  const b = new Array<number>(len).fill(0);
  for (let m = 0; m < vv.length; m++) {
    const vm = vv[m];
    if (m <= M) {
      const am = polys[m];
      for (let j = 0; j <= m; j++) {
        b[j] += vm * am[m - j];
      }
    } else {
      b[m] += vm;
    }
  }
  return { b, a: aM.slice() };
}

/**
 * Filter a signal using a lattice FIR or lattice-ladder IIR structure, matching
 * MATLAB `latcfilt(k, x)` and `latcfilt(k, v, x)`.
 *
 * @param k - Reflection coefficients
 * @param vOrX - Input signal `x` (FIR lattice, 2 args) or ladder coefficients `v` (IIR lattice-ladder, 3+ args)
 * @param xArg - Input signal `x` when `v` is provided
 * @param ziArg - Optional initial delay state (length `k.length`)
 * @returns `{ f, g, zf }` where `f` is the filtered output and `g` the backward error output
 */
export function latcfilt(
  k: RealVec | VectorMatrix,
  vOrX: RealVec | VectorMatrix,
  xArg?: RealVec | VectorMatrix,
  ziArg?: RealVec | VectorMatrix
): LatticeFilterResult {
  const kv = readVec('latcfilt', k);
  const M = kv.length;

  // 2-argument form: FIR lattice latcfilt(k, x)
  if (xArg === undefined) {
    const xv = readVec('latcfilt', vOrX);
    const state = new Float64Array(M);
    const f = new Array<number>(xv.length);
    const g = new Array<number>(xv.length);
    for (let n = 0; n < xv.length; n++) {
      let fn = xv[n];
      let gnPrev = xv[n];
      for (let m = 0; m < M; m++) {
        const delayed = state[m];
        state[m] = gnPrev;
        const km = kv[m];
        const nextF = fn + km * delayed;
        const nextG = km * fn + delayed;
        fn = nextF;
        gnPrev = nextG;
      }
      f[n] = fn;
      g[n] = gnPrev;
    }
    return { f, g, zf: Array.from(state) };
  }

  // 3/4-argument form: IIR lattice-ladder latcfilt(k, v, x, zi?)
  const vv = readVec('latcfilt', vOrX);
  const xv = readVec('latcfilt', xArg);
  const state = new Float64Array(M);
  if (ziArg !== undefined) {
    const ziv = readVec('latcfilt', ziArg);
    if (ziv.length !== M) {
      throw new RangeError(`latcfilt: zi must have length ${M} (got ${ziv.length})`);
    }
    for (let m = 0; m < M; m++) state[m] = ziv[m];
  }

  const f = new Array<number>(xv.length);
  const g = new Array<number>(xv.length);
  const gStage = new Float64Array(M + 1);
  for (let n = 0; n < xv.length; n++) {
    let fn = xv[n];
    // Backward recursion through lattice stages m = M-1 .. 0.
    for (let m = M - 1; m >= 0; m--) {
      fn -= kv[m] * state[m];
      gStage[m + 1] = state[m] + kv[m] * fn;
    }
    gStage[0] = fn;
    // Ladder combination y[n] = sum_{m=0}^M v[m] * gStage[m].
    let yn = 0;
    for (let m = 0; m <= M; m++) {
      if (m < vv.length) yn += vv[m] * gStage[m];
    }
    // Shift delay states.
    for (let m = 0; m < M; m++) state[m] = gStage[m];
    f[n] = yn;
    g[n] = gStage[M];
  }
  return { f, g, zf: Array.from(state) };
}

// ---------------------------------------------------------------------------
// Polynomial scaling & stabilization: `polyscale`, `polystab`
// ---------------------------------------------------------------------------

/**
 * Scale the roots of polynomial `a` in the z-plane by scalar factor `alpha`:
 * `b[k] = a[k] * alpha^k`, matching MATLAB `polyscale(a, alpha)`.
 */
export function polyscale(a: RealVec | VectorMatrix, alpha: number): number[] {
  const av = readVec('polyscale', a);
  if (typeof alpha !== 'number' || !Number.isFinite(alpha)) {
    throw new RangeError(`polyscale: alpha must be a finite number (got ${alpha})`);
  }
  return av.map((v, k) => v * Math.pow(alpha, k));
}

/**
 * Stabilize a polynomial `a` by reflecting any roots outside the unit circle
 * (`|r| > 1`) inside to `1 / conj(r)` while preserving leading coefficient `a[0]`,
 * matching MATLAB `polystab(a)`.
 */
export function polystab(a: RealVec | VectorMatrix): number[] {
  const av = readVec('polystab', a);
  if (av.length === 0) return [];
  if (av.length === 1 || av.every((v) => v === 0)) return av.slice();
  const lead = av[0];
  if (lead === 0) {
    throw new RangeError('polystab: leading coefficient a[0] must be non-zero');
  }
  const roots = polyRootsAberth(av);
  const reflected = roots.map((r) => {
    const r2 = r.re * r.re + r.im * r.im;
    if (r2 > 1) {
      // 1 / conj(r) = r / |r|^2
      return new Complex(r.re / r2, r.im / r2);
    }
    return r;
  });
  return polyFromRoots(reflected).map((v) => v * lead);
}

// ---------------------------------------------------------------------------
// Partial-fraction expansion in z^{-1}: `residuez`
// ---------------------------------------------------------------------------

function cPolyMulAsc(a: readonly Complex[], b: readonly Complex[]): Complex[] {
  const res = Array.from({ length: a.length + b.length - 1 }, () => new Complex(0, 0));
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      res[i + j] = cAdd(res[i + j], cMul(a[i], b[j]));
    }
  }
  return res;
}

function solveComplexMatrix(AIn: Complex[][], bIn: Complex[]): Complex[] {
  const n = bIn.length;
  const A = AIn.map((row) => row.map((v) => new Complex(v.re, v.im)));
  const b = bIn.map((v) => new Complex(v.re, v.im));
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = Math.hypot(A[col][col].re, A[col][col].im);
    for (let r = col + 1; r < n; r++) {
      const m = Math.hypot(A[r][col].re, A[r][col].im);
      if (m > best) {
        best = m;
        piv = r;
      }
    }
    if (best < 1e-15) throw new RangeError('residuez: singular linear system');
    if (piv !== col) {
      [A[col], A[piv]] = [A[piv], A[col]];
      [b[col], b[piv]] = [b[piv], b[col]];
    }
    const pivVal = A[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = cDiv(A[r][col], pivVal);
      if (factor.re === 0 && factor.im === 0) continue;
      for (let c = col; c < n; c++) A[r][c] = cSub(A[r][c], cMul(factor, A[col][c]));
      b[r] = cSub(b[r], cMul(factor, b[col]));
    }
  }
  const x = Array.from({ length: n }, () => new Complex(0, 0));
  for (let r = n - 1; r >= 0; r--) {
    let sum = b[r];
    for (let c = r + 1; c < n; c++) sum = cSub(sum, cMul(A[r][c], x[c]));
    x[r] = cDiv(sum, A[r][r]);
  }
  return x;
}

/**
 * Partial-fraction expansion of `B(z^{-1}) / A(z^{-1})` in negative powers of `z`,
 * matching `scipy.signal.residuez(b, a, tol=1e-3)` and MATLAB `residuez`.
 *
 * Produces `{ r, p, k }` satisfying:
 * `B(z^{-1}) / A(z^{-1}) = sum_i r[i] / (1 - p[i] z^{-1})^{m_i} + sum_j k[j] z^{-j}`.
 *
 * @param b - Numerator coefficients in ascending powers of `z^{-1}`
 * @param a - Denominator coefficients in ascending powers of `z^{-1}` (`a[0] !== 0`)
 * @param tol - Relative tolerance for clustering repeated poles (default `1e-3`)
 * @returns `{ r, p, k }`
 */
export function residuez(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix,
  tol = 1e-3
): ResidueZResult {
  const bvRaw = readVec('residuez', b);
  const avRaw = readVec('residuez', a);
  if (typeof tol !== 'number' || !Number.isFinite(tol) || !(tol > 0)) {
    throw new RangeError(`residuez: tol must be a positive finite number (got ${tol})`);
  }
  const av = stripTrailingZeros(avRaw);
  const bv = stripTrailingZeros(bvRaw);
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('residuez: denominator a must be non-empty with a[0] !== 0');
  }
  const a0 = av[0];
  const an = av.map((v) => v / a0);
  const bn = bv.map((v) => v / a0);
  const N = an.length - 1;
  const M = bn.length - 1;

  if (N === 0) {
    return { r: [], p: [], k: bn };
  }

  // Polynomial long division in u = z^{-1} eliminating powers u^M .. u^N.
  const rem = bn.slice();
  const kOut: number[] = M >= N ? new Array<number>(M - N + 1).fill(0) : [];
  const aLast = an[N];
  for (let deg = M; deg >= N; deg--) {
    const q = rem[deg] / aLast;
    kOut[deg - N] = q;
    for (let j = 0; j <= N; j++) {
      rem[deg - N + j] -= q * an[j];
    }
  }
  const remProper = Array.from({ length: N }, (_, i) => (i < rem.length ? rem[i] : 0));

  // Find poles p of A(u) = prod (1 - p_i u) -> roots of sum_{j=0}^N a_j z^{N-j}.
  const rawPoles = polyRootsAberth(an);
  // Sort deterministically by real part, then imaginary part (matching SciPy ordering).
  rawPoles.sort((x, y) => x.re - y.re || x.im - y.im);

  // Cluster repeated poles within tol.
  const used = new Array<boolean>(N).fill(false);
  const clusters: { pole: Complex; mult: number }[] = [];
  for (let i = 0; i < N; i++) {
    if (used[i]) continue;
    used[i] = true;
    let sumRe = rawPoles[i].re;
    let sumIm = rawPoles[i].im;
    let cnt = 1;
    const scale = Math.max(1, Math.hypot(rawPoles[i].re, rawPoles[i].im));
    for (let j = i + 1; j < N; j++) {
      if (used[j]) continue;
      if (
        Math.hypot(rawPoles[j].re - rawPoles[i].re, rawPoles[j].im - rawPoles[i].im) <=
        tol * scale
      ) {
        used[j] = true;
        sumRe += rawPoles[j].re;
        sumIm += rawPoles[j].im;
        cnt++;
      }
    }
    clusters.push({ pole: new Complex(sumRe / cnt, sumIm / cnt), mult: cnt });
  }

  // Build N x N linear system in ascending powers u^0 .. u^{N-1}:
  // sum_c sum_{m=1..mult_c} r_{c,m} * A(u) / (1 - p_c u)^m = R(u).
  const cols: Complex[][] = [];
  const polesOut: Complex[] = [];
  for (let ci = 0; ci < clusters.length; ci++) {
    const { pole, mult } = clusters[ci];
    let other: Complex[] = [new Complex(1, 0)];
    for (let cj = 0; cj < clusters.length; cj++) {
      if (cj === ci) continue;
      const fac = [new Complex(1, 0), clusters[cj].pole.negate()];
      for (let t = 0; t < clusters[cj].mult; t++) other = cPolyMulAsc(other, fac);
    }
    const selfFac = [new Complex(1, 0), pole.negate()];
    for (let m = 1; m <= mult; m++) {
      let poly = other;
      for (let t = 0; t < mult - m; t++) poly = cPolyMulAsc(poly, selfFac);
      const col = Array.from({ length: N }, (_, idx) =>
        idx < poly.length ? poly[idx] : new Complex(0, 0)
      );
      cols.push(col);
      polesOut.push(pole);
    }
  }

  const rhs = remProper.map((v) => new Complex(v, 0));
  const mat: Complex[][] = Array.from({ length: N }, (_, row) =>
    Array.from({ length: N }, (_, col) => cols[col][row])
  );
  const residues = solveComplexMatrix(mat, rhs);

  return { r: residues, p: polesOut, k: kOut };
}

// ---------------------------------------------------------------------------
// SOS / ZPK / SS conversions & section scaling
// ---------------------------------------------------------------------------

/**
 * Scale cascaded second-order sections so cumulative section transfer functions
 * have unit norm (`'inf'` / `'Linf'`, `'two'` / `'L2'`, or `'one'` / `'L1'`),
 * matching MATLAB `scaleFilterSections` / `sos` scaling.
 *
 * Returns `{ sos, g }` preserving the overall transfer function `g * prod(sos_scaled) == prod(sos)`.
 *
 * @param sosInput - `nSections x 6` SOS matrix
 * @param norm - Scaling norm: `'inf'` / `'Linf'` (default), `'two'` / `'L2'`, or `'one'` / `'L1'`
 * @returns `{ sos, g }`
 */
export function scaleFilterSections(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  norm: 'inf' | 'Linf' | 'two' | 'L2' | 'one' | 'L1' = 'Linf'
): ScaledSosResult {
  const rawSos: readonly (readonly number[])[] = nativeMatrixRows(sosInput);
  if (rawSos.length === 0) return { sos: [], g: 1 };
  for (const sec of rawSos) {
    if (sec.length !== 6) {
      throw new RangeError('scaleFilterSections: each section must have 6 entries');
    }
    if (sec[3] === 0) throw new RangeError('scaleFilterSections: section a0 must be non-zero');
  }
  const mode = norm.toLowerCase();
  if (
    mode !== 'inf' &&
    mode !== 'linf' &&
    mode !== 'two' &&
    mode !== 'l2' &&
    mode !== 'one' &&
    mode !== 'l1'
  ) {
    throw new TypeError(`scaleFilterSections: unsupported norm ${JSON.stringify(norm)}`);
  }

  // Normalize each section so a0 = 1 and track initial gain.
  const sos: number[][] = rawSos.map((sec) => {
    const a0 = sec[3];
    return [sec[0] / a0, sec[1] / a0, sec[2] / a0, 1, sec[4] / a0, sec[5] / a0];
  });

  // Compute cumulative partial transfer functions H_0, H_0*H_1, ..., H_0*...*H_{L-1}
  // and scale each section numerator by 1 / norm(cumH_i) so internal nodes stay bounded.
  let cumB = [1];
  let cumA = [1];
  let totalScale = 1;
  for (let i = 0; i < sos.length; i++) {
    cumB = realPolyMul(cumB, sos[i].slice(0, 3));
    cumA = realPolyMul(cumA, sos[i].slice(3, 6));
    let nrm: number;
    if (mode === 'inf' || mode === 'linf') {
      nrm = filternorm(cumB, cumA, Infinity);
    } else if (mode === 'two' || mode === 'l2') {
      nrm = filternorm(cumB, cumA, 2);
    } else {
      // L1 impulse-response norm sum |h[n]|
      const { h } = impz(cumB, cumA);
      nrm = h.reduce((acc, v) => acc + Math.abs(v), 0);
    }
    if (Number.isFinite(nrm) && nrm > 0) {
      sos[i][0] /= nrm;
      sos[i][1] /= nrm;
      sos[i][2] /= nrm;
      cumB = cumB.map((v) => v / nrm);
      totalScale *= nrm;
    }
  }
  return { sos, g: totalScale };
}

/**
 * Convert a transfer function `(b, a)` to cascaded second-order sections,
 * matching `scipy.signal.tf2sos(b, a)` and MATLAB `tf2sos(b, a, order?, scale?)`.
 *
 * @param b - Numerator coefficients
 * @param a - Denominator coefficients (`a[0] !== 0`)
 * @param orderOrOpts - Optional `'up' | 'down'` or `{ order?, scale? }`
 * @param scaleArg - Optional scaling norm (`'none' | 'inf' | 'two' | 'one'`)
 * @returns `nSections x 6` SOS matrix
 */
export function tf2sos(
  b: RealVec | VectorMatrix,
  a: RealVec | VectorMatrix,
  orderOrOpts?: 'up' | 'down' | SosConvertOptions,
  scaleArg?: 'none' | 'inf' | 'two' | 'one'
): number[][] {
  const bv = readVec('tf2sos', b);
  const av = readVec('tf2sos', a);
  if (av.length === 0 || av[0] === 0) {
    throw new RangeError('tf2sos: denominator a must be non-empty with a[0] !== 0');
  }
  const order: 'up' | 'down' =
    typeof orderOrOpts === 'string' ? orderOrOpts : (orderOrOpts?.order ?? 'up');
  const scale =
    typeof orderOrOpts === 'object' && orderOrOpts !== null
      ? (orderOrOpts.scale ?? 'none')
      : (scaleArg ?? 'none');
  if (order !== 'up' && order !== 'down') {
    throw new TypeError(`tf2sos: order must be 'up' or 'down' (got ${JSON.stringify(order)})`);
  }

  const bTrim = trimLeadingZeros(bv);
  const aTrim = trimLeadingZeros(av);
  const zeros = polyRootsAberth(bTrim);
  const poles = polyRootsAberth(aTrim);
  const k = bTrim[0] / aTrim[0];

  if (poles.length === 0 && zeros.length === 0) {
    return [[k, 0, 0, 1, 0, 0]];
  }
  // Pad poles with zeros at z = 0 for FIR filters (where deg(b) > deg(a)).
  const pPad = poles.slice();
  while (pPad.length < zeros.length) pPad.push(new Complex(0, 0));

  let sos = zpk2sosNearest(zeros, pPad, k, false);
  if (order === 'down') {
    // Move gain from section 0, reverse order, and reapply gain to new section 0.
    const gain = sos[0][0] !== 0 ? sos[0][0] : 1;
    sos[0][0] /= gain;
    sos[0][1] /= gain;
    sos[0][2] /= gain;
    sos = sos.slice().reverse();
    sos[0][0] *= gain;
    sos[0][1] *= gain;
    sos[0][2] *= gain;
  }
  if (scale !== 'none') {
    const scaled = scaleFilterSections(sos, scale);
    // Fold gain back into section 0 so returned SOS matrix has exact overall gain.
    scaled.sos[0][0] *= scaled.g;
    scaled.sos[0][1] *= scaled.g;
    scaled.sos[0][2] *= scaled.g;
    return scaled.sos;
  }
  return sos;
}

/**
 * Convert cascaded second-order sections to zero-pole-gain `{ z, p, k }` directly
 * (factoring each biquad quadratically without high-order polynomial expansion),
 * matching MATLAB `sos2zp(sos, g)` and `scipy.signal.sos2zpk(sos)`.
 *
 * @param sosInput - `nSections x 6` SOS matrix
 * @param g - Optional overall scalar gain (default `1`)
 * @returns `{ z, p, k }`
 */
export function sos2zp(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  g = 1
): ZpkFilter {
  if (typeof g !== 'number' || !Number.isFinite(g)) {
    throw new RangeError(`sos2zp: gain g must be a finite number (got ${g})`);
  }
  const sos: readonly (readonly number[])[] = nativeMatrixRows(sosInput);
  const zAll: Complex[] = [];
  const pAll: Complex[] = [];
  let k = g;

  for (const sec of sos) {
    if (sec.length !== 6) {
      throw new RangeError('sos2zp: each section must have 6 coefficients [b0,b1,b2,a0,a1,a2]');
    }
    const bSec = sec.slice(0, 3);
    const aSec = sec.slice(3, 6);
    if (aSec[0] === 0) throw new RangeError('sos2zp: section a0 must be non-zero');

    // Cancel a shared trailing zero (first-order section padded as [b0, b1, 0, a0, a1, 0]).
    const isFirstOrder = bSec[2] === 0 && aSec[2] === 0;
    const bEff = isFirstOrder ? bSec.slice(0, 2) : bSec;
    const aEff = isFirstOrder ? aSec.slice(0, 2) : aSec;

    const bTrim = trimLeadingZeros(bEff);
    const aTrim = trimLeadingZeros(aEff);
    k *= bTrim[0] / aTrim[0];
    zAll.push(...polyRootsAberth(bTrim));
    pAll.push(...polyRootsAberth(aTrim));
  }

  return {
    z: zAll.length > 0 ? cplxpair(zAll, 1e-6) : [],
    p: pAll.length > 0 ? cplxpair(pAll, 1e-6) : [],
    k,
  };
}

/**
 * Convert cascaded second-order sections to a state-space realization `{ A, B, C, D }`
 * via series cascade of per-section controllable-canonical biquads, matching MATLAB
 * `sos2ss(sos, g)`.
 *
 * @param sosInput - `nSections x 6` SOS matrix
 * @param g - Optional overall scalar gain (default `1`)
 * @returns State-space `{ A, B, C, D }`
 */
export function sos2ss(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  g = 1
): StateSpace {
  if (typeof g !== 'number' || !Number.isFinite(g)) {
    throw new RangeError(`sos2ss: gain g must be a finite number (got ${g})`);
  }
  const sos: readonly (readonly number[])[] = nativeMatrixRows(sosInput);
  if (sos.length === 0) return { A: [], B: [], C: [], D: [[g]] };

  // Series cascade of SISO state-space blocks:
  // Given sys1 = (A1, B1, C1, D1) followed by sys2 = (A2, B2, C2, D2):
  //   A = [[A1, 0], [B2*C1, A2]]
  //   B = [[B1], [B2*D1]]
  //   C = [D2*C1, C2]
  //   D = D2*D1
  let acc: StateSpace | undefined;
  for (let s = 0; s < sos.length; s++) {
    const sec = sos[s];
    if (sec.length !== 6) {
      throw new RangeError('sos2ss: each section must have 6 coefficients [b0,b1,b2,a0,a1,a2]');
    }
    const isFirstOrder = sec[2] === 0 && sec[5] === 0;
    const bSec = (isFirstOrder ? sec.slice(0, 2) : sec.slice(0, 3)).map((v) =>
      s === 0 ? v * g : v
    );
    const aSec = isFirstOrder ? sec.slice(3, 5) : sec.slice(3, 6);
    const cur = tf2ss(bSec, aSec);

    if (acc === undefined) {
      acc = cur;
    } else {
      const prev = acc;
      const n1 = prev.A.length;
      const n2 = cur.A.length;
      const n = n1 + n2;
      const A = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let i = 0; i < n1; i++) {
        for (let j = 0; j < n1; j++) A[i][j] = prev.A[i][j];
      }
      for (let i = 0; i < n2; i++) {
        for (let j = 0; j < n1; j++) A[n1 + i][j] = cur.B[i][0] * prev.C[0][j];
        for (let j = 0; j < n2; j++) A[n1 + i][n1 + j] = cur.A[i][j];
      }
      const B = Array.from({ length: n }, (_, i) => [
        i < n1 ? prev.B[i][0] : cur.B[i - n1][0] * prev.D[0][0],
      ]);
      const C = [
        Array.from({ length: n }, (_, j) =>
          j < n1 ? cur.D[0][0] * prev.C[0][j] : cur.C[0][j - n1]
        ),
      ];
      const D = [[cur.D[0][0] * prev.D[0][0]]];
      acc = { A, B, C, D };
    }
  }
  return acc ?? { A: [], B: [], C: [], D: [[g]] };
}

/**
 * Convert a SISO (or selected input column `iu`) state-space system `(A, B, C, D)`
 * to zero-pole-gain `{ z, p, k }`, matching MATLAB `ss2zp` and `scipy.signal.ss2zpk`.
 *
 * @param AInput - State transition matrix (`n x n`)
 * @param BInput - Input matrix (`n x m`)
 * @param CInput - Output matrix (`1 x n`)
 * @param DInput - Feedthrough matrix (`1 x m`)
 * @param iu - Optional 0-based input column index (default `0`)
 * @returns `{ z, p, k }`
 */
export function ss2zp(
  AInput: NativeMatrixInput<number[][]>,
  BInput: NativeMatrixInput<number[][]>,
  CInput: NativeMatrixInput<number[][]>,
  DInput: NativeMatrixInput<number[][]>,
  iu = 0
): ZpkFilter {
  const A = nativeMatrixRows(AInput);
  const B = nativeMatrixRows(BInput);
  const C = nativeMatrixRows(CInput);
  const D = nativeMatrixRows(DInput);
  if (!Number.isInteger(iu) || iu < 0) {
    throw new RangeError(`ss2zp: input index iu must be a non-negative integer (got ${iu})`);
  }
  const nCols = B.length > 0 ? B[0].length : D.length > 0 ? D[0].length : 0;
  if (nCols > 0 && iu >= nCols) {
    throw new RangeError(`ss2zp: input index iu=${iu} out of range [0, ${nCols})`);
  }
  const bCol = B.map((row) => [row[iu]]);
  const dCol = D.map((row) => [row[iu]]);
  const { num, den } = ss2tf(A, bCol, C, dCol);
  const bTrim = trimLeadingZeros(num);
  const aTrim = trimLeadingZeros(den);
  const z = polyRootsAberth(bTrim);
  const p = polyRootsAberth(aTrim);
  const k = bTrim[0] / aTrim[0];
  return {
    z: z.length > 0 ? cplxpair(z, 1e-5) : [],
    p: p.length > 0 ? cplxpair(p, 1e-5) : [],
    k,
  };
}

/**
 * Convert a state-space system `(A, B, C, D)` to cascaded second-order sections,
 * matching MATLAB `ss2sos(A, B, C, D, iu?, order?, scale?)`.
 *
 * @param A - State transition matrix
 * @param B - Input matrix
 * @param C - Output matrix
 * @param D - Feedthrough matrix
 * @param iu - Optional 0-based input column index (default `0`)
 * @param orderOrOpts - Optional `'up' | 'down'` or `{ order?, scale? }`
 * @param scaleArg - Optional section scaling norm
 * @returns `nSections x 6` SOS matrix
 */
export function ss2sos(
  A: NativeMatrixInput<number[][]>,
  B: NativeMatrixInput<number[][]>,
  C: NativeMatrixInput<number[][]>,
  D: NativeMatrixInput<number[][]>,
  iu = 0,
  orderOrOpts?: 'up' | 'down' | SosConvertOptions,
  scaleArg?: 'none' | 'inf' | 'two' | 'one'
): number[][] {
  const { z, p, k } = ss2zp(A, B, C, D, iu);
  if (p.length === 0 && z.length === 0) return [[k, 0, 0, 1, 0, 0]];
  const pPad = p.slice();
  while (pPad.length < z.length) pPad.push(new Complex(0, 0));
  let sos = zpk2sosNearest(z, pPad, k, false);

  const order: 'up' | 'down' =
    typeof orderOrOpts === 'string' ? orderOrOpts : (orderOrOpts?.order ?? 'up');
  const scale =
    typeof orderOrOpts === 'object' && orderOrOpts !== null
      ? (orderOrOpts.scale ?? 'none')
      : (scaleArg ?? 'none');
  if (order === 'down') {
    const gain = sos[0][0] !== 0 ? sos[0][0] : 1;
    sos[0][0] /= gain;
    sos[0][1] /= gain;
    sos[0][2] /= gain;
    sos = sos.slice().reverse();
    sos[0][0] *= gain;
    sos[0][1] *= gain;
    sos[0][2] *= gain;
  }
  if (scale !== 'none') {
    const scaled = scaleFilterSections(sos, scale);
    scaled.sos[0][0] *= scaled.g;
    scaled.sos[0][1] *= scaled.g;
    scaled.sos[0][2] *= scaled.g;
    return scaled.sos;
  }
  assertLoopOrder('ss2sos', 'sections', sos.length, 5000);
  return sos;
}
