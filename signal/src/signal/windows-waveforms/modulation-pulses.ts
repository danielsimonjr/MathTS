/**
 * Waveform generators, pulse functions, Marcum Q-function, and analog
 * modulation/demodulation (`gauspuls`, `gmonopuls`, `diric`, `marcumq`,
 * `rectpuls`, `tripuls`, `pulstran`, `sawtoothWave`, `triangleWave`,
 * `modulate`, `demod`, `vco`).
 *
 * @packageDocumentation
 */

import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { butter, lfilter } from '../filters/filter-design.js';

const TWO_PI = 2 * Math.PI;
const SQRT_E = Math.sqrt(Math.E);

/** Input type for 1-D real vectors or typed arrays. */
type RealSeq = readonly number[] | Float64Array;

function assertFiniteNum(fn: string, name: string, value: number): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite, got ${value}`);
  }
}

function asRealArray(fn: string, x: unknown): number[] {
  if (typeof x === 'number') return [x];
  if (Array.isArray(x) || x instanceof Float64Array) {
    return numberVector(fn, x as RealSeq);
  }
  throw new TypeError(`${fn}: expected a number or 1-D numeric array`);
}

// =============================================================================
// Gaussian RF Pulse (MATLAB gauspuls / SciPy gausspulse)
// =============================================================================

/** Options for {@link gauspuls}. */
export interface GauspulsOptions {
  /** Also return the quadrature (sine-modulated) component `yq` (default `false`). */
  retquad?: boolean;
  /** Also return the Gaussian envelope `yenv` (default `false`). */
  retenv?: boolean;
  /** Cutoff time reference level in dB (`< 0`, default `-60`), used in `'cutoff'` mode. */
  tpr?: number;
}

/** Multi-output result returned by {@link gauspuls} when `retquad` or `retenv` is enabled. */
export interface GauspulsResult {
  /** In-phase (cosine-modulated) Gaussian pulse. */
  yi: number[];
  /** Quadrature (sine-modulated) Gaussian pulse (present when `retquad: true`). */
  yq?: number[];
  /** Gaussian envelope `exp(-a * t^2)` (present when `retenv: true`). */
  yenv?: number[];
}

/**
 * Gaussian-modulated sinusoidal RF pulse, matching MATLAB `gauspuls` and
 * `scipy.signal.gausspulse`.
 *
 * - `gauspuls('cutoff', fc?, bw?, bwr?, tpr?)` returns the cutoff time `tc` at which
 *   the pulse envelope falls to `tpr` dB below peak (`default tpr = -60`).
 * - `gauspuls(t, fc?, bw?, bwr?, opts?)` returns the in-phase pulse `number[]` when
 *   neither `retquad` nor `retenv` is requested, or `{ yi, yq?, yenv? }` when either
 *   flag is `true`.
 *
 * @param t - Sample times (number or 1-D numeric array) or `'cutoff'`
 * @param fc - Center frequency in Hz (`>= 0`, default `1000`)
 * @param bw - Fractional bandwidth (`> 0`, default `0.5`)
 * @param bwr - Fractional bandwidth reference level in dB (`< 0`, default `-6`)
 * @param tprOrOpts - Cutoff threshold `tpr` in dB (`< 0`, default `-60`) or {@link GauspulsOptions}
 * @returns Cutoff time scalar, in-phase vector `number[]`, or {@link GauspulsResult}
 */
export function gauspuls(
  t: 'cutoff',
  fc?: number,
  bw?: number,
  bwr?: number,
  tprOrOpts?: number | GauspulsOptions
): number;
export function gauspuls(
  t: number | RealSeq,
  fc?: number,
  bw?: number,
  bwr?: number,
  tprOrOpts?: GauspulsOptions
): number[] | GauspulsResult;
export function gauspuls(
  t: 'cutoff' | number | RealSeq,
  fc: number = 1000,
  bw: number = 0.5,
  bwr: number = -6,
  tprOrOpts?: number | GauspulsOptions
): number | number[] | GauspulsResult {
  assertFiniteNum('gauspuls', 'fc', fc);
  assertFiniteNum('gauspuls', 'bw', bw);
  assertFiniteNum('gauspuls', 'bwr', bwr);
  if (fc < 0) throw new RangeError(`gauspuls: fc must be >= 0, got ${fc}`);
  if (!(bw > 0)) throw new RangeError(`gauspuls: bw must be > 0, got ${bw}`);
  if (!(bwr < 0)) throw new RangeError(`gauspuls: bwr must be < 0 dB, got ${bwr}`);

  const ref = Math.pow(10, bwr / 20);
  const a = -((Math.PI * fc * bw) ** 2) / (4 * Math.log(ref));

  if (typeof t === 'string') {
    if (t !== 'cutoff') {
      throw new RangeError(`gauspuls: string first argument must be 'cutoff', got '${t}'`);
    }
    const tpr =
      typeof tprOrOpts === 'number'
        ? tprOrOpts
        : tprOrOpts !== undefined
          ? (tprOrOpts.tpr ?? -60)
          : -60;
    assertFiniteNum('gauspuls', 'tpr', tpr);
    if (!(tpr < 0)) throw new RangeError(`gauspuls: tpr must be < 0 dB, got ${tpr}`);
    const tref = Math.pow(10, tpr / 20);
    return Math.sqrt(-Math.log(tref) / a);
  }

  let retquad = false;
  let retenv = false;
  if (tprOrOpts !== undefined) {
    if (typeof tprOrOpts !== 'object' || tprOrOpts === null || Array.isArray(tprOrOpts)) {
      throw new TypeError('gauspuls: options must be a plain object');
    }
    retquad = tprOrOpts.retquad ?? false;
    retenv = tprOrOpts.retenv ?? false;
  }

  const ts = asRealArray('gauspuls', t);
  const n = ts.length;
  const yi = new Array<number>(n);
  const yq = retquad ? new Array<number>(n) : undefined;
  const yenv = retenv ? new Array<number>(n) : undefined;

  for (let i = 0; i < n; i++) {
    const x = ts[i];
    const env = Math.exp(-a * x * x);
    const angle = TWO_PI * fc * x;
    yi[i] = env * Math.cos(angle);
    if (yq) yq[i] = env * Math.sin(angle);
    if (yenv) yenv[i] = env;
  }

  if (!retquad && !retenv) return yi;
  const res: GauspulsResult = { yi };
  if (yq) res.yq = yq;
  if (yenv) res.yenv = yenv;
  return res;
}

// =============================================================================
// Gaussian Monopulse (MATLAB gmonopuls)
// =============================================================================

/**
 * Unit-amplitude Gaussian monopulse, matching MATLAB `gmonopuls(t, fc)` and
 * `gmonopuls('cutoff', fc)`.
 *
 * Defined by `y(t) = e^(1/2) * (t / sigma) * exp(-0.5 * (t / sigma)^2)` where
 * `sigma = 1 / (2 * pi * fc)`. In `'cutoff'` mode, returns the time duration
 * between maximum and minimum amplitude: `tc = 1 / (pi * fc)`.
 *
 * @param t - Sample times (number or 1-D numeric array) or `'cutoff'`
 * @param fc - Center frequency in Hz (`> 0`, default `1000`)
 * @returns Cutoff duration scalar or monopulse samples `number[]`
 */
export function gmonopuls(t: 'cutoff', fc?: number): number;
export function gmonopuls(t: number | RealSeq, fc?: number): number[];
export function gmonopuls(t: 'cutoff' | number | RealSeq, fc: number = 1000): number | number[] {
  assertFiniteNum('gmonopuls', 'fc', fc);
  if (!(fc > 0)) throw new RangeError(`gmonopuls: fc must be > 0, got ${fc}`);

  if (typeof t === 'string') {
    if (t !== 'cutoff') {
      throw new RangeError(`gmonopuls: string first argument must be 'cutoff', got '${t}'`);
    }
    return 1 / (Math.PI * fc);
  }

  const ts = asRealArray('gmonopuls', t);
  const invSigma = TWO_PI * fc;
  return ts.map((x) => {
    const u = x * invSigma;
    return SQRT_E * u * Math.exp(-0.5 * u * u);
  });
}

// =============================================================================
// Dirichlet / Periodic Sinc Function (MATLAB diric)
// =============================================================================

/**
 * Dirichlet (periodic sinc) function, matching MATLAB `diric(x, n)`.
 *
 * `diric(x, n) = sin(n * x / 2) / (n * sin(x / 2))` with removable singularities
 * evaluated analytically as `(-1)^(k * (n - 1))` when `x = 2 * pi * k`.
 *
 * @param x - Angle(s) in radians (scalar or 1-D numeric array)
 * @param n - Positive integer order
 * @returns Scalar when `x` is a number, or `number[]` when `x` is a vector
 */
export function diric(x: number, n: number): number;
export function diric(x: RealSeq, n: number): number[];
export function diric(x: number | RealSeq, n: number): number | number[] {
  if (typeof n !== 'number') {
    throw new TypeError(`diric: n must be a positive integer, got ${typeof n}`);
  }
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`diric: n must be a positive integer, got ${n}`);
  }
  const evalOne = (val: number): number => {
    if (typeof val !== 'number') {
      throw new TypeError(`diric: x must contain numbers, got ${typeof val}`);
    }
    if (!Number.isFinite(val)) return NaN;
    const half = val / 2;
    const denom = Math.sin(half);
    if (Math.abs(denom) < 1e-12) {
      const k = Math.round(val / TWO_PI);
      return (n - 1) % 2 === 0 || k % 2 === 0 ? 1 : -1;
    }
    return Math.sin(n * half) / (n * denom);
  };
  if (typeof x === 'number') return evalOne(x);
  return asRealArray('diric', x).map(evalOne);
}

// =============================================================================
// Generalized Marcum Q-Function (MATLAB marcumq)
// =============================================================================

const LANCZOS_G = 7;
const LANCZOS_COEFFS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];

function lnGamma(z: number): number {
  const x = z - 1;
  let sum = LANCZOS_COEFFS[0];
  for (let i = 1; i < LANCZOS_COEFFS.length; i++) {
    sum += LANCZOS_COEFFS[i] / (x + i);
  }
  const t = x + LANCZOS_G + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(sum);
}

/** Regularized lower incomplete gamma P(s, x) for s > 0, x >= 0. */
function regGammaP(s: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= s + 1) return 1 - regGammaQ(s, x);
  let term = 1 / s;
  let sum = term;
  for (let k = 1; k <= 1000; k++) {
    term *= x / (s + k);
    sum += term;
    if (Math.abs(term) <= Math.abs(sum) * 1e-16) break;
  }
  return Math.exp(-x + s * Math.log(x) - lnGamma(s)) * sum;
}

/** Regularized upper incomplete gamma Q(s, x) for s > 0, x >= 0. */
function regGammaQ(s: number, x: number): number {
  if (x <= 0) return 1;
  if (x < s + 1) return 1 - regGammaP(s, x);
  const tiny = 1e-300;
  let b = x + 1 - s;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 1000; i++) {
    const an = -i * (i - s);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) <= 1e-15) break;
  }
  return Math.exp(-x + s * Math.log(x) - lnGamma(s)) * h;
}

function marcumQScalar(a: number, b: number, m: number): number {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(m)) return NaN;
  if (a < 0 || b < 0) {
    throw new RangeError(`marcumq: a and b must be >= 0, got a=${a}, b=${b}`);
  }
  if (!Number.isFinite(m) || m <= 0) {
    throw new RangeError(`marcumq: order m must be a finite positive number, got ${m}`);
  }
  if (b === 0) return 1;
  if (b === Infinity) return a === Infinity ? NaN : 0;
  if (a === Infinity) return 1;
  const y = 0.5 * b * b;
  if (a === 0) return regGammaQ(m, y);

  const lambda = 0.5 * a * a;
  // Choose the smaller tail so all terms are non-negative with zero catastrophic cancellation.
  const useUpper = y >= lambda + m;
  const k0 = Math.floor(lambda);
  const logW0 = -lambda + k0 * Math.log(lambda) - lnGamma(k0 + 1);
  const w0 = Math.exp(logW0);
  const tailFn = useUpper ? regGammaQ : regGammaP;

  let sum = w0 * tailFn(m + k0, y);

  // Sum upward from mode k0.
  let wk = w0;
  for (let k = k0 + 1; k <= k0 + 20_000; k++) {
    wk *= lambda / k;
    if (wk === 0) break;
    const term = wk * tailFn(m + k, y);
    sum += term;
    if (term <= sum * 1e-16 && wk <= 1e-16) break;
  }

  // Sum downward from mode k0.
  wk = w0;
  for (let k = k0 - 1; k >= 0; k--) {
    wk *= (k + 1) / lambda;
    if (wk === 0) break;
    const term = wk * tailFn(m + k, y);
    sum += term;
    if (term <= sum * 1e-16 && wk <= 1e-16) break;
  }

  const clamped = Math.min(1, Math.max(0, sum));
  return useUpper ? clamped : Math.min(1, Math.max(0, 1 - clamped));
}

/**
 * Generalized Marcum Q-function `Q_m(a, b)`, matching MATLAB `marcumq(a, b, m)`.
 *
 * Defined by `Q_m(a, b) = (1 / a^(m-1)) * integral_b^inf x^m exp(-(x^2 + a^2)/2) I_{m-1}(a*x) dx`,
 * equivalently the survival function of the noncentral chi-squared distribution
 * `ncx2.sf(b^2, df = 2*m, nc = a^2)`.
 *
 * @param a - Non-negative real scalar or array
 * @param b - Non-negative real scalar or array
 * @param m - Positive order (default `1`)
 * @returns Scalar when both `a` and `b` are numbers, or `number[]` when either is a vector
 */
export function marcumq(a: number, b: number, m?: number): number;
export function marcumq(a: number | RealSeq, b: number | RealSeq, m?: number): number | number[];
export function marcumq(
  a: number | RealSeq,
  b: number | RealSeq,
  m: number = 1
): number | number[] {
  if (typeof m !== 'number') {
    throw new TypeError(`marcumq: m must be a number, got ${typeof m}`);
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return marcumQScalar(a, b, m);
  }
  const aa = asRealArray('marcumq', a);
  const bb = asRealArray('marcumq', b);
  if (aa.length !== bb.length && aa.length !== 1 && bb.length !== 1) {
    throw new RangeError(`marcumq: incompatible lengths ${aa.length} and ${bb.length}`);
  }
  const len = Math.max(aa.length, bb.length);
  const out = new Array<number>(len);
  for (let i = 0; i < len; i++) {
    out[i] = marcumQScalar(aa.length === 1 ? aa[0] : aa[i], bb.length === 1 ? bb[0] : bb[i], m);
  }
  return out;
}

// =============================================================================
// Aperiodic Pulses & Pulse Trains (MATLAB rectpuls, tripuls, pulstran)
// =============================================================================

/**
 * Sampled aperiodic rectangle pulse of width `w` centered at `0`, matching MATLAB
 * `rectpuls(t, w)`.
 *
 * Returns `1` for `-w/2 <= t < w/2` (half-open at `+w/2` per MATLAB) and `0` elsewhere.
 *
 * @param t - Sample time(s) (scalar or 1-D numeric array)
 * @param w - Pulse width (`> 0`, default `1`)
 * @returns Scalar or `number[]` pulse values
 */
export function rectpuls(t: number, w?: number): number;
export function rectpuls(t: RealSeq, w?: number): number[];
export function rectpuls(t: number | RealSeq, w: number = 1): number | number[] {
  assertFiniteNum('rectpuls', 'w', w);
  if (!(w > 0)) throw new RangeError(`rectpuls: width w must be > 0, got ${w}`);
  const half = w / 2;
  const evalOne = (x: number): number => {
    if (Number.isNaN(x)) return NaN;
    return x >= -half && x < half ? 1 : 0;
  };
  if (typeof t === 'number') return evalOne(t);
  return asRealArray('rectpuls', t).map(evalOne);
}

/**
 * Sampled aperiodic triangular pulse of width `w` and skew `s`, matching MATLAB
 * `tripuls(t, w, s)`.
 *
 * The triangle spans `(-w/2, w/2)` with unit peak at `t = s * w / 2` (`s ∈ [-1, 1]`).
 *
 * @param t - Sample time(s) (scalar or 1-D numeric array)
 * @param w - Pulse width (`> 0`, default `1`)
 * @param s - Skew parameter in `[-1, 1]` (default `0`, symmetric)
 * @returns Scalar or `number[]` pulse values
 */
export function tripuls(t: number, w?: number, s?: number): number;
export function tripuls(t: RealSeq, w?: number, s?: number): number[];
export function tripuls(t: number | RealSeq, w: number = 1, s: number = 0): number | number[] {
  assertFiniteNum('tripuls', 'w', w);
  assertFiniteNum('tripuls', 's', s);
  if (!(w > 0)) throw new RangeError(`tripuls: width w must be > 0, got ${w}`);
  if (!(s >= -1 && s <= 1)) throw new RangeError(`tripuls: skew s must be in [-1, 1], got ${s}`);
  const half = w / 2;
  const peak = half * s;
  const evalOne = (x: number): number => {
    if (Number.isNaN(x)) return NaN;
    if (x <= -half || x >= half) return 0;
    if (x === peak) return 1;
    if (x < peak) return (x + half) / (peak + half);
    return (half - x) / (half - peak);
  };
  if (typeof t === 'number') return evalOne(t);
  return asRealArray('tripuls', t).map(evalOne);
}

/** Built-in pulse names supported by {@link pulstran}. */
export type PulseName = 'rectpuls' | 'tripuls' | 'gauspuls' | 'gmonopuls';

/** Prototype pulse accepted by {@link pulstran}: function, built-in name, or sampled array. */
export type PulsePrototype =
  ((t: number[], ...args: readonly unknown[]) => number[]) | PulseName | RealSeq;

/** Delay/gain specification for {@link pulstran}: 1-D delays or 2-column `[delay, gain]` pairs. */
export type PulstranDelays = RealSeq | readonly (readonly [number, number])[];

/**
 * Pulse train generator, matching MATLAB `pulstran(t, d, func, ...)`.
 *
 * Evaluates `y(t) = sum_k a_k * pulse(t - d_k)` where `d` gives delays `d_k`
 * (optionally paired with amplitude gains `[d_k, a_k]`) and `func` is a pulse
 * function, built-in pulse name (`'rectpuls' | 'tripuls' | 'gauspuls' | 'gmonopuls'`),
 * or a sampled prototype vector (with optional `fs` and `'linear' | 'nearest'` interpolation).
 *
 * @param t - Evaluation time grid
 * @param d - Pulse delays `[d_0, ...]` or `[delay, gain]` pairs
 * @param func - Pulse generator function, built-in name, or sampled prototype vector
 * @param args - Extra arguments passed to `func`, or `[fs?, method?]` for sampled prototypes
 * @returns Superposed pulse train samples of length `t.length`
 */
export function pulstran(
  t: RealSeq,
  d: PulstranDelays,
  func: PulsePrototype,
  ...args: readonly unknown[]
): number[] {
  const ts = asRealArray('pulstran', t);
  const n = ts.length;
  const out = new Array<number>(n).fill(0);

  // Normalize delays & gains.
  const delays: number[] = [];
  const gains: number[] = [];
  if (d instanceof Float64Array) {
    for (let i = 0; i < d.length; i++) {
      delays.push(d[i]);
      gains.push(1);
    }
  } else if (Array.isArray(d)) {
    for (let i = 0; i < d.length; i++) {
      const entry: unknown = d[i];
      if (typeof entry === 'number') {
        delays.push(entry);
        gains.push(1);
      } else if (Array.isArray(entry) && entry.length === 2) {
        const [dk, ak] = entry as readonly unknown[];
        if (typeof dk !== 'number' || typeof ak !== 'number') {
          throw new TypeError('pulstran: [delay, gain] entries must be numbers');
        }
        delays.push(dk);
        gains.push(ak);
      } else {
        throw new TypeError('pulstran: d must be a numeric vector or array of [delay, gain] pairs');
      }
    }
  } else {
    throw new TypeError('pulstran: d must be a numeric vector or array of [delay, gain] pairs');
  }

  if (n === 0 || delays.length === 0) return out;

  // Resolve generator function or sampled prototype interpolation.
  let evalPulse: (shifted: number[]) => number[];
  if (typeof func === 'function') {
    evalPulse = (shifted) => func(shifted, ...args);
  } else if (typeof func === 'string') {
    switch (func) {
      case 'rectpuls': {
        const w = args[0] === undefined ? 1 : Number(args[0]);
        evalPulse = (shifted) => rectpuls(shifted, w);
        break;
      }
      case 'tripuls': {
        const w = args[0] === undefined ? 1 : Number(args[0]);
        const s = args[1] === undefined ? 0 : Number(args[1]);
        evalPulse = (shifted) => tripuls(shifted, w, s);
        break;
      }
      case 'gauspuls': {
        const fc = args[0] === undefined ? 1000 : Number(args[0]);
        const bw = args[1] === undefined ? 0.5 : Number(args[1]);
        const bwr = args[2] === undefined ? -6 : Number(args[2]);
        evalPulse = (shifted) => gauspuls(shifted, fc, bw, bwr) as number[];
        break;
      }
      case 'gmonopuls': {
        const fc = args[0] === undefined ? 1000 : Number(args[0]);
        evalPulse = (shifted) => gmonopuls(shifted, fc);
        break;
      }
      default:
        throw new RangeError(`pulstran: unknown built-in pulse '${String(func)}'`);
    }
  } else if (Array.isArray(func) || func instanceof Float64Array) {
    const proto = numberVector('pulstran', func as RealSeq);
    const fs = args[0] === undefined ? 1 : Number(args[0]);
    if (!Number.isFinite(fs) || !(fs > 0)) {
      throw new RangeError(`pulstran: fs must be finite and > 0, got ${fs}`);
    }
    const method = args[1] === undefined ? 'linear' : String(args[1]);
    if (method !== 'linear' && method !== 'nearest') {
      throw new RangeError(`pulstran: interpolation method must be 'linear' or 'nearest'`);
    }
    const pLen = proto.length;
    evalPulse = (shifted) =>
      shifted.map((tau) => {
        if (pLen === 0) return 0;
        const pos = tau * fs;
        if (pos < 0 || pos > pLen - 1) return 0;
        if (method === 'nearest') return proto[Math.round(pos)];
        const lo = Math.floor(pos);
        const hi = Math.min(pLen - 1, lo + 1);
        const frac = pos - lo;
        return proto[lo] * (1 - frac) + proto[hi] * frac;
      });
  } else {
    throw new TypeError('pulstran: func must be a function, built-in pulse name, or sample vector');
  }

  const shifted = new Array<number>(n);
  for (let k = 0; k < delays.length; k++) {
    const dk = delays[k];
    const ak = gains[k];
    for (let i = 0; i < n; i++) shifted[i] = ts[i] - dk;
    const contrib = evalPulse(shifted);
    for (let i = 0; i < n; i++) out[i] += ak * contrib[i];
  }
  return out;
}

// =============================================================================
// Mathematica Periodic Waveforms (SawtoothWave, TriangleWave)
// =============================================================================

/** Options for {@link sawtoothWave} and {@link triangleWave}. */
export interface PeriodicWaveOptions {
  /** Minimum output value (default `0` for `sawtoothWave`, `-1` for `triangleWave`). */
  min?: number;
  /** Maximum output value (default `1`). */
  max?: number;
  /** Wave period (default `1`, must be `> 0`). */
  period?: number;
  /** Horizontal phase shift subtracted before scaling by `period` (default `0`). */
  phase?: number;
}

function isNumericTuple(x: unknown): x is readonly [number, number] {
  return Array.isArray(x);
}

function parseWaveOpts(
  fn: string,
  rangeOrOpts: readonly [number, number] | PeriodicWaveOptions | undefined,
  defaultMin: number,
  defaultMax: number
): { min: number; max: number; period: number; phase: number } {
  if (rangeOrOpts === undefined) {
    return { min: defaultMin, max: defaultMax, period: 1, phase: 0 };
  }
  if (isNumericTuple(rangeOrOpts)) {
    if (rangeOrOpts.length !== 2) {
      throw new RangeError(`${fn}: [min, max] range must have length 2`);
    }
    const [min, max] = rangeOrOpts;
    assertFiniteNum(fn, 'min', min);
    assertFiniteNum(fn, 'max', max);
    return { min, max, period: 1, phase: 0 };
  }
  if (typeof rangeOrOpts !== 'object' || rangeOrOpts === null) {
    throw new TypeError(`${fn}: second argument must be [min, max] or an options object`);
  }
  const min = rangeOrOpts.min ?? defaultMin;
  const max = rangeOrOpts.max ?? defaultMax;
  const period = rangeOrOpts.period ?? 1;
  const phase = rangeOrOpts.phase ?? 0;
  assertFiniteNum(fn, 'min', min);
  assertFiniteNum(fn, 'max', max);
  assertFiniteNum(fn, 'period', period);
  assertFiniteNum(fn, 'phase', phase);
  if (!(period > 0)) throw new RangeError(`${fn}: period must be > 0, got ${period}`);
  return { min, max, period, phase };
}

/**
 * Sawtooth wave matching Mathematica `SawtoothWave[x]` and `SawtoothWave[{min, max}, x]`.
 *
 * Defaults to period `1` and range `[0, 1)`: `x - floor(x)`. Supports optional
 * `[min, max]` range or `{ min, max, period, phase }`.
 *
 * @param x - Evaluation point(s) (scalar or 1-D numeric array)
 * @param rangeOrOpts - Optional `[min, max]` tuple or {@link PeriodicWaveOptions}
 * @returns Scalar or `number[]` waveform values
 */
export function sawtoothWave(
  x: number,
  rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions
): number;
export function sawtoothWave(
  x: RealSeq,
  rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions
): number[];
export function sawtoothWave(
  x: number | RealSeq,
  rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions
): number | number[] {
  const { min, max, period, phase } = parseWaveOpts('sawtoothWave', rangeOrOpts, 0, 1);
  const evalOne = (val: number): number => {
    if (!Number.isFinite(val)) return NaN;
    const u = (val - phase) / period;
    const frac = u - Math.floor(u);
    return min + (max - min) * frac;
  };
  if (typeof x === 'number') return evalOne(x);
  return asRealArray('sawtoothWave', x).map(evalOne);
}

/**
 * Triangle wave matching Mathematica `TriangleWave[x]` and `TriangleWave[{min, max}, x]`.
 *
 * Defaults to period `1` and range `[-1, 1]`, starting at `0` at `x = 0`, reaching `+1`
 * at `x = 1/4`, `0` at `x = 1/2`, and `-1` at `x = 3/4`.
 *
 * @param x - Evaluation point(s) (scalar or 1-D numeric array)
 * @param rangeOrOpts - Optional `[min, max]` tuple or {@link PeriodicWaveOptions}
 * @returns Scalar or `number[]` waveform values
 */
export function triangleWave(
  x: number,
  rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions
): number;
export function triangleWave(
  x: RealSeq,
  rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions
): number[];
export function triangleWave(
  x: number | RealSeq,
  rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions
): number | number[] {
  const { min, max, period, phase } = parseWaveOpts('triangleWave', rangeOrOpts, -1, 1);
  const mid = 0.5 * (min + max);
  const amp = 0.5 * (max - min);
  const evalOne = (val: number): number => {
    if (!Number.isFinite(val)) return NaN;
    const u = (val - phase) / period;
    const f = u - Math.floor(u);
    let tri: number;
    if (f < 0.25) tri = 4 * f;
    else if (f < 0.75) tri = 2 - 4 * f;
    else tri = 4 * f - 4;
    return mid + amp * tri;
  };
  if (typeof x === 'number') return evalOne(x);
  return asRealArray('triangleWave', x).map(evalOne);
}

// =============================================================================
// Analog Modulation, Demodulation & VCO (MATLAB modulate, demod, vco)
// =============================================================================

/** Modulation scheme accepted by {@link modulate} and {@link demod}. */
export type ModulationMethod =
  'am' | 'amdsb-sc' | 'amdsb-tc' | 'amssb' | 'fm' | 'pm' | 'qam' | 'pwm' | 'ppm';

/** Result of QAM demodulation from {@link demod}. */
export interface QamDemodResult {
  /** Recovered in-phase baseband signal. */
  i: number[];
  /** Recovered quadrature baseband signal. */
  q: number[];
}

/** Compute the imaginary part of the analytic signal (Hilbert transform) via exact FFT. */
function hilbertImag(x: readonly number[]): number[] {
  const n = x.length;
  if (n === 0) return [];
  const real = new Float64Array(x);
  const spec = fftExactFloat64(real, undefined, false);
  const hRe = new Float64Array(n);
  const hIm = new Float64Array(n);
  hRe[0] = spec.real[0];
  hIm[0] = spec.imag[0];
  const half = Math.floor((n - 1) / 2);
  for (let k = 1; k <= half; k++) {
    hRe[k] = 2 * spec.real[k];
    hIm[k] = 2 * spec.imag[k];
  }
  if (n % 2 === 0) {
    hRe[n / 2] = spec.real[n / 2];
    hIm[n / 2] = spec.imag[n / 2];
  }
  const inv = fftExactFloat64(hRe, hIm, true);
  return Array.from(inv.imag);
}

/** Zero-phase 5th-order Butterworth lowpass filter matching MATLAB `demod` baseband recovery. */
function basebandLowpass(x: readonly number[], fc: number, fs: number): number[] {
  const n = x.length;
  if (n === 0) return [];
  const wn = Math.min(0.95, Math.max(1e-4, (2 * fc) / fs));
  const { b, a } = butter(5, wn);
  const fwd = lfilter(b, a, x);
  const rev = lfilter(b, a, fwd.slice().reverse()).reverse();
  return rev;
}

/** Unwrap a 1-D radian phase vector (local helper). */
function unwrapRad(phases: readonly number[]): number[] {
  const n = phases.length;
  if (n === 0) return [];
  const out = new Array<number>(n);
  out[0] = phases[0];
  let offset = 0;
  for (let i = 1; i < n; i++) {
    const diff = phases[i] - phases[i - 1];
    if (diff > Math.PI) {
      offset -= TWO_PI * Math.floor((diff + Math.PI) / TWO_PI);
    } else if (diff < -Math.PI) {
      offset += TWO_PI * Math.floor((-diff + Math.PI) / TWO_PI);
    }
    out[i] = phases[i] + offset;
  }
  return out;
}

/**
 * Analog signal modulation, matching MATLAB `modulate(x, fc, fs, method, opt)`.
 *
 * Supported methods:
 * - `'am'` / `'amdsb-sc'` (default): DSB suppressed-carrier `x[n] * cos(2*pi*fc*n/fs)`
 * - `'amdsb-tc'`: DSB transmitted-carrier `(x[n] - opt) * cos(2*pi*fc*n/fs)` (default `opt = min(x)`)
 * - `'amssb'`: Single-sideband `x[n]*cos(wt) - H(x)[n]*sin(wt)`
 * - `'fm'`: Frequency modulation `cos(2*pi*fc*n/fs + opt * cumsum(x))`
 * - `'pm'`: Phase modulation `cos(2*pi*fc*n/fs + opt * x[n])`
 * - `'qam'`: Quadrature amplitude modulation `x[n]*cos(wt) + q[n]*sin(wt)` (`opt` is quadrature vector `q`)
 * - `'pwm'`: Pulse-width modulation (`x ∈ [0, 1]`, period `fs / fc`)
 * - `'ppm'`: Pulse-position modulation (`x ∈ [0, 1]`, pulse width fraction `opt` default `0.1`)
 *
 * @param x - Baseband message signal
 * @param fc - Carrier frequency in Hz (`> 0`, `< fs / 2`)
 * @param fs - Sampling frequency in Hz (`> 2 * fc`)
 * @param method - Modulation scheme (default `'am'`)
 * @param opt - Method-specific scalar parameter or quadrature array (for `'qam'`)
 * @returns Modulated real signal
 */
export function modulate(
  x: RealSeq,
  fc: number,
  fs: number,
  method: ModulationMethod = 'am',
  opt?: number | RealSeq
): number[] {
  const sig = numberVector('modulate', x);
  assertFiniteNum('modulate', 'fc', fc);
  assertFiniteNum('modulate', 'fs', fs);
  if (!(fc > 0) || !(fs > 0)) {
    throw new RangeError('modulate: fc and fs must be > 0');
  }
  if (fs < 2 * fc) {
    throw new RangeError(`modulate: fs (${fs}) must be >= 2 * fc (${2 * fc})`);
  }
  const n = sig.length;
  if (n === 0) return [];
  const omega = (TWO_PI * fc) / fs;

  switch (method) {
    case 'am':
    case 'amdsb-sc':
      return sig.map((v, i) => v * Math.cos(omega * i));
    case 'amdsb-tc': {
      let offset: number;
      if (opt === undefined) {
        offset = Math.min(...sig);
      } else if (typeof opt === 'number') {
        assertFiniteNum('modulate', 'opt', opt);
        offset = opt;
      } else {
        throw new TypeError('modulate(amdsb-tc): opt must be a number');
      }
      return sig.map((v, i) => (v - offset) * Math.cos(omega * i));
    }
    case 'amssb': {
      const h = hilbertImag(sig);
      return sig.map((v, i) => v * Math.cos(omega * i) - h[i] * Math.sin(omega * i));
    }
    case 'fm': {
      let kf: number;
      if (opt === undefined) {
        let maxAbs = 0;
        for (let i = 0; i < n; i++) maxAbs = Math.max(maxAbs, Math.abs(sig[i]));
        kf = maxAbs > 0 ? omega / maxAbs : omega;
      } else if (typeof opt === 'number') {
        assertFiniteNum('modulate', 'opt', opt);
        kf = opt;
      } else {
        throw new TypeError('modulate(fm): opt must be a number');
      }
      const out = new Array<number>(n);
      let acc = 0;
      for (let i = 0; i < n; i++) {
        acc += sig[i];
        out[i] = Math.cos(omega * i + kf * acc);
      }
      return out;
    }
    case 'pm': {
      let kp: number;
      if (opt === undefined) {
        let maxAbs = 0;
        for (let i = 0; i < n; i++) maxAbs = Math.max(maxAbs, Math.abs(sig[i]));
        kp = maxAbs > 0 ? Math.PI / maxAbs : Math.PI;
      } else if (typeof opt === 'number') {
        assertFiniteNum('modulate', 'opt', opt);
        kp = opt;
      } else {
        throw new TypeError('modulate(pm): opt must be a number');
      }
      return sig.map((v, i) => Math.cos(omega * i + kp * v));
    }
    case 'qam': {
      if (opt === undefined || typeof opt === 'number') {
        throw new TypeError('modulate(qam): quadrature signal vector opt is required');
      }
      const q = numberVector('modulate', opt);
      if (q.length !== n) {
        throw new RangeError(
          `modulate(qam): I and Q signals must have equal length (${n} vs ${q.length})`
        );
      }
      return sig.map((v, i) => v * Math.cos(omega * i) + q[i] * Math.sin(omega * i));
    }
    case 'pwm': {
      const samplesPerPulse = Math.max(1, Math.round(fs / fc));
      const out = new Array<number>(n * samplesPerPulse).fill(0);
      for (let i = 0; i < n; i++) {
        const duty = Math.min(1, Math.max(0, sig[i]));
        const width = Math.round(duty * samplesPerPulse);
        const base = i * samplesPerPulse;
        for (let j = 0; j < width; j++) out[base + j] = 1;
      }
      return out;
    }
    case 'ppm': {
      const samplesPerPulse = Math.max(1, Math.round(fs / fc));
      const pulseFrac = typeof opt === 'number' ? opt : 0.1;
      assertFiniteNum('modulate', 'opt', pulseFrac);
      const pulseWidth = Math.max(1, Math.round(pulseFrac * samplesPerPulse));
      const out = new Array<number>(n * samplesPerPulse).fill(0);
      for (let i = 0; i < n; i++) {
        const pos = Math.min(
          samplesPerPulse - pulseWidth,
          Math.max(0, Math.round(sig[i] * samplesPerPulse))
        );
        const base = i * samplesPerPulse + pos;
        for (let j = 0; j < pulseWidth && base + j < out.length; j++) out[base + j] = 1;
      }
      return out;
    }
    default:
      throw new RangeError(`modulate: unknown method '${String(method)}'`);
  }
}

/**
 * Analog signal demodulation, matching MATLAB `demod(y, fc, fs, method, opt)`.
 *
 * Inverts {@link modulate} for `'am'` / `'amdsb-sc'`, `'amdsb-tc'`, `'amssb'`,
 * `'fm'`, `'pm'`, `'qam'` (returning `{ i, q }`), `'pwm'`, and `'ppm'`.
 *
 * @param y - Modulated signal
 * @param fc - Carrier frequency in Hz (`> 0`)
 * @param fs - Sampling frequency in Hz (`>= 2 * fc`)
 * @param method - Demodulation scheme (default `'am'`)
 * @param opt - Optional method-specific parameter matching {@link modulate}
 * @returns Demodulated signal `number[]` or `{ i, q }` for `'qam'`
 */
export function demod(
  y: RealSeq,
  fc: number,
  fs: number,
  method?: Exclude<ModulationMethod, 'qam'>,
  opt?: number
): number[];
export function demod(y: RealSeq, fc: number, fs: number, method: 'qam'): QamDemodResult;
export function demod(
  y: RealSeq,
  fc: number,
  fs: number,
  method: ModulationMethod = 'am',
  opt?: number
): number[] | QamDemodResult {
  const sig = numberVector('demod', y);
  assertFiniteNum('demod', 'fc', fc);
  assertFiniteNum('demod', 'fs', fs);
  if (!(fc > 0) || !(fs > 0)) {
    throw new RangeError('demod: fc and fs must be > 0');
  }
  if (fs < 2 * fc) {
    throw new RangeError(`demod: fs (${fs}) must be >= 2 * fc (${2 * fc})`);
  }
  const n = sig.length;
  if (n === 0) return method === 'qam' ? { i: [], q: [] } : [];
  const omega = (TWO_PI * fc) / fs;

  switch (method) {
    case 'am':
    case 'amdsb-sc':
    case 'amssb': {
      const mixed = sig.map((v, i) => 2 * v * Math.cos(omega * i));
      return basebandLowpass(mixed, fc, fs);
    }
    case 'amdsb-tc': {
      const offset = opt ?? 0;
      assertFiniteNum('demod', 'opt', offset);
      const mixed = sig.map((v, i) => 2 * v * Math.cos(omega * i));
      return basebandLowpass(mixed, fc, fs).map((v) => v + offset);
    }
    case 'qam': {
      const mixedI = sig.map((v, i) => 2 * v * Math.cos(omega * i));
      const mixedQ = sig.map((v, i) => 2 * v * Math.sin(omega * i));
      return {
        i: basebandLowpass(mixedI, fc, fs),
        q: basebandLowpass(mixedQ, fc, fs),
      };
    }
    case 'pm': {
      const kp = opt ?? Math.PI;
      assertFiniteNum('demod', 'opt', kp);
      if (kp === 0) throw new RangeError('demod(pm): sensitivity opt must be non-zero');
      const h = hilbertImag(sig);
      const rawPhase = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        const c = Math.cos(omega * i);
        const s = Math.sin(omega * i);
        // Complex baseband: (sig + j*h) * exp(-j*omega*i)
        const re = sig[i] * c + h[i] * s;
        const im = h[i] * c - sig[i] * s;
        rawPhase[i] = Math.atan2(im, re);
      }
      return unwrapRad(rawPhase).map((p) => p / kp);
    }
    case 'fm': {
      const kf = opt ?? omega;
      assertFiniteNum('demod', 'opt', kf);
      if (kf === 0) throw new RangeError('demod(fm): sensitivity opt must be non-zero');
      const h = hilbertImag(sig);
      const rawPhase = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        const c = Math.cos(omega * i);
        const s = Math.sin(omega * i);
        const re = sig[i] * c + h[i] * s;
        const im = h[i] * c - sig[i] * s;
        rawPhase[i] = Math.atan2(im, re);
      }
      const unwrapped = unwrapRad(rawPhase);
      const out = new Array<number>(n);
      out[0] = unwrapped[0] / kf;
      for (let i = 1; i < n; i++) {
        out[i] = (unwrapped[i] - unwrapped[i - 1]) / kf;
      }
      return out;
    }
    case 'pwm': {
      const samplesPerPulse = Math.max(1, Math.round(fs / fc));
      const count = Math.floor(n / samplesPerPulse);
      const out = new Array<number>(count);
      for (let i = 0; i < count; i++) {
        let high = 0;
        const base = i * samplesPerPulse;
        for (let j = 0; j < samplesPerPulse; j++) {
          if (sig[base + j] > 0.5) high++;
        }
        out[i] = high / samplesPerPulse;
      }
      return out;
    }
    case 'ppm': {
      const samplesPerPulse = Math.max(1, Math.round(fs / fc));
      const count = Math.floor(n / samplesPerPulse);
      const out = new Array<number>(count);
      for (let i = 0; i < count; i++) {
        const base = i * samplesPerPulse;
        let first = 0;
        for (let j = 0; j < samplesPerPulse; j++) {
          if (sig[base + j] > 0.5) {
            first = j;
            break;
          }
        }
        out[i] = first / samplesPerPulse;
      }
      return out;
    }
    default:
      throw new RangeError(`demod: unknown method '${String(method)}'`);
  }
}

/**
 * Voltage-controlled oscillator (VCO), matching MATLAB `vco(x, fminMax, fs)`.
 *
 * Modulates the instantaneous frequency of a cosine carrier according to control
 * signal `x` (nominally in `[-1, 1]`):
 * - When `fRange` is `[fmin, fmax]`, `x = -1` maps to `fmin` and `x = +1` maps to `fmax`.
 * - When `fRange` is a scalar `fc`, `x = 0` gives frequency `fc` and `x = ±1` gives `fc ± fc`.
 * - Defaults to `fs = 1` and `fRange = [0, fs / 2]`.
 *
 * @param x - Control signal (nominally in `[-1, 1]`)
 * @param fRange - `[fmin, fmax]` tuple or scalar carrier frequency `fc` (default `[0, fs / 2]`)
 * @param fs - Sampling frequency in Hz (default `1`)
 * @returns Frequency-modulated cosine output of length `x.length`
 */
export function vco(
  x: RealSeq,
  fRange?: number | readonly [number, number],
  fs: number = 1
): number[] {
  const sig = numberVector('vco', x);
  assertFiniteNum('vco', 'fs', fs);
  if (!(fs > 0)) throw new RangeError(`vco: fs must be > 0, got ${fs}`);

  let fc: number;
  let fdev: number;
  if (fRange === undefined) {
    fc = fs / 4;
    fdev = fs / 4;
  } else if (typeof fRange === 'number') {
    assertFiniteNum('vco', 'fc', fRange);
    if (!(fRange >= 0 && fRange <= fs / 2)) {
      throw new RangeError(`vco: carrier frequency must be in [0, fs/2], got ${fRange}`);
    }
    fc = fRange;
    fdev = fRange;
  } else if (Array.isArray(fRange) && fRange.length === 2) {
    const [fmin, fmax] = fRange;
    assertFiniteNum('vco', 'fmin', fmin);
    assertFiniteNum('vco', 'fmax', fmax);
    if (!(fmin >= 0 && fmin <= fmax && fmax <= fs / 2)) {
      throw new RangeError(`vco: require 0 <= fmin <= fmax <= fs/2, got [${fmin}, ${fmax}]`);
    }
    fc = 0.5 * (fmin + fmax);
    fdev = 0.5 * (fmax - fmin);
  } else {
    throw new TypeError('vco: fRange must be a number or [fmin, fmax] tuple');
  }

  const n = sig.length;
  const out = new Array<number>(n);
  let integral = 0;
  for (let i = 0; i < n; i++) {
    // MATLAB vco integrates instantaneous frequency (fc + fdev * x) with trapezoidal/cumulative phase.
    if (i > 0) {
      integral += 0.5 * (sig[i - 1] + sig[i]);
    }
    const phase = (TWO_PI / fs) * (fc * i + fdev * integral);
    out[i] = Math.cos(phase);
  }
  return out;
}
