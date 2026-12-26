/**
 * Filters with the best magnitude or group delay in the least p-th norm: `iirlpnorm`, `iirlpnormc`,
 * `firlpnorm` and `iirgrpdelay`, and the least-squares IIR filter `iirls` for a complex response.
 *
 * The filters are cascades of second-order sections. The poles of each section are functions of two
 * free variables whose range is the disk of the permitted radius, so every step gives a stable
 * filter (Antoniou, *Digital Signal Processing*, chapter 16).
 *
 * @packageDocumentation
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { assertLoopOrder } from '../../shared/limits.js';
import { solveLeastSquaresQR } from '../../numeric/splines-and-interpolation/helpers.js';
import { polyRootsAberth, realPolyMul, type BaFilter } from '../filters/filter-transforms.js';
import { invfreqz } from '../linear-prediction/rational-fit.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';

/** Options that all least p-th designs share. */
export interface LpNormOptions {
  /**
   * Norm: `p`, or `[p1, p2]` to go from `p1` to `p2` by doubling (default `[2, 128]`). The values are
   * even; 128 is nearly the maximum norm.
   */
  p?: number | readonly [number, number];
  /** Number of frequencies per coefficient (default 20). */
  density?: number;
}

/** Options for {@link iirlpnorm}. */
export interface IirLpNormOptions extends LpNormOptions {
  /** Largest radius of a pole, in `(0, 1)` (default 0.999999). */
  radius?: number;
  /** Filter from which the search starts, with the orders of the result. */
  initial?: BaFilter;
}

/** Options for {@link firlpnorm}. */
export interface FirLpNormOptions extends LpNormOptions {
  /** Keep all zeros inside or on the unit circle (default `false`). */
  minphase?: boolean;
}

/** Filter of a least p-th design. */
export interface LpNormFilter extends BaFilter {
  /** Norm `(Σ (w |e|)^p / N)^(1/p)` of the weighted error at the `N` frequencies. */
  error: number;
}

/** Allpass filter of {@link iirgrpdelay}. */
export interface GroupDelayFilter extends LpNormFilter {
  /** Constant delay that the filter has on top of the wanted group delay. */
  tau: number;
}

interface Grid {
  /** Frequencies in rad/sample. */
  w: number[];
  desired: number[];
  weight: number[];
}

/** Frequencies of all bands with the desired values and the weights, linear between the points. */
function readGrid(
  fn: string,
  f: SignalInput,
  edges: SignalInput,
  a: SignalInput,
  w: SignalInput | undefined,
  count: number
): Grid {
  const points = finiteSignal(fn, f, 'f', 2);
  const band = finiteSignal(fn, edges, 'edges', 2);
  const values = finiteSignal(fn, a, 'a', 2);
  const weights = w === undefined ? points.map(() => 1) : finiteSignal(fn, w, 'w', 2);
  if (values.length !== points.length || weights.length !== points.length) {
    throw new RangeError(`${fn}: f, a and w must have the same length`);
  }
  if (!points.every((v, i) => v >= 0 && v <= 1 && (i === 0 || v > points[i - 1]))) {
    throw new RangeError(`${fn}: f must increase within [0, 1]`);
  }
  if (weights.some((v) => !(v > 0))) throw new RangeError(`${fn}: w must be positive`);
  if (band.length % 2 !== 0 || !band.every((v, i) => i === 0 || v > band[i - 1])) {
    throw new RangeError(`${fn}: edges must hold pairs of increasing band edges`);
  }
  const outside = band.find((v) => !points.includes(v));
  if (outside !== undefined) {
    throw new RangeError(`${fn}: the edge ${outside} must also be a frequency of f`);
  }
  let total = 0;
  for (let i = 0; i < band.length; i += 2) total += band[i + 1] - band[i];
  const at = (y: readonly number[], v: number): number => {
    const i = Math.max(
      1,
      points.findIndex((u) => u >= v)
    );
    const t = (v - points[i - 1]) / (points[i] - points[i - 1]);
    return y[i - 1] + t * (y[i] - y[i - 1]);
  };
  const grid: Grid = { w: [], desired: [], weight: [] };
  for (let i = 0; i < band.length; i += 2) {
    const [lo, hi] = [band[i], band[i + 1]];
    const n = Math.max(8, Math.ceil((count * (hi - lo)) / total));
    for (let k = 0; k <= n; k++) {
      const v = k === n ? hi : lo + ((hi - lo) * k) / n;
      grid.w.push(Math.PI * v);
      grid.desired.push(at(values, v));
      grid.weight.push(at(weights, v));
    }
  }
  return grid;
}

function readNorms(fn: string, p: LpNormOptions['p']): number[] {
  const range =
    p === undefined ? [2, 128] : typeof p === 'number' ? [p, p] : finiteSignal(fn, p, 'p', 2);
  if (
    range.length !== 2 ||
    range.some((v) => !Number.isInteger(v) || v % 2 !== 0 || v < 2 || v > 1024)
  ) {
    throw new RangeError(`${fn}: p must hold even integers from 2 to 1024`);
  }
  if (range[0] > range[1]) throw new RangeError(`${fn}: p must increase`);
  const out: number[] = [];
  for (let v = range[0]; v < range[1]; v *= 2) out.push(v);
  return [...out, range[1]];
}

/**
 * Minimize `Σ e_i(x)^p` by the Levenberg-Marquardt method on `(e_i / max |e|)^(p/2)`, for each `p`
 * in turn. The derivatives are central differences, which `error` fills at a cost of `2 x.length`
 * evaluations.
 */
function minimizeNorm(
  fn: string,
  error: (x: readonly number[]) => Float64Array,
  start: readonly number[],
  norms: readonly number[]
): { x: number[]; error: number } {
  let x = start.slice();
  let e = error(x);
  const norm = (v: Float64Array, p: number): number => {
    const peak = v.reduce((m, u) => Math.max(m, Math.abs(u)), 0);
    if (!(peak > 0) || !Number.isFinite(peak)) return peak === 0 ? 0 : Infinity;
    return peak * (v.reduce((s, u) => s + Math.abs(u / peak) ** p, 0) / v.length) ** (1 / p);
  };
  let value = Infinity;
  for (const p of norms) {
    value = norm(e, p);
    let damping = 1e-3;
    let small = 0;
    // The norms before the last one only lead towards the solution.
    const limit = p === norms[norms.length - 1] ? 300 : 25;
    for (let iteration = 0; iteration < limit && small < 4 && value > 0; iteration++) {
      const peak = e.reduce((m, u) => Math.max(m, Math.abs(u)), 0);
      const scaled = Array.from(e, (u) => Math.sign(u) * Math.abs(u / peak) ** (p / 2));
      const factor = Array.from(e, (u) => ((p / 2) * Math.abs(u / peak) ** (p / 2 - 1)) / peak);
      const columns = x.map((v, j) => {
        const h = 1e-6 * Math.max(1, Math.abs(v));
        const probe = x.slice();
        probe[j] = v + h;
        const up = error(probe);
        probe[j] = v - h;
        const down = error(probe);
        return up.map((u, i) => (factor[i] * (u - down[i])) / (2 * h));
      });
      const scales = columns.map((c) => Math.sqrt(c.reduce((s, v) => s + v * v, 0)) || 1);
      const matrix = scaled.map((_, i) => columns.map((c, j) => c[i] / scales[j]));
      let accepted = false;
      for (let attempt = 0; attempt < 12; attempt++) {
        const ridge = scales.map((_, j) =>
          scales.map((__, k) => (j === k ? Math.sqrt(damping) : 0))
        );
        const step = solveLeastSquaresQR(
          [...matrix, ...ridge],
          [...scaled.map((v) => -v), ...scales.map(() => 0)],
          fn
        );
        const next = x.map((v, j) => v + step[j] / scales[j]);
        const trial = error(next);
        const reached = norm(trial, p);
        if (reached < value) {
          small = value - reached < 1e-9 * value ? small + 1 : 0;
          [x, e, value] = [next, trial, reached];
          damping = Math.max(damping / 5, 1e-15);
          accepted = true;
          break;
        }
        damping = Math.min(damping * 4, 1e12);
      }
      if (!accepted) break;
    }
  }
  return { x, error: value };
}

/** Coefficients `[1, c1, c2]` of a section whose roots lie within `radius`, for any `u` and `v`. */
function boundedSection(u: number, v: number, radius: number): [number, number] {
  const c2 = Math.tanh(u);
  return [radius * (1 + c2) * Math.tanh(v), radius * radius * c2];
}

/** The inverse of {@link boundedSection} for roots that are moved into the permitted disk. */
function boundedVariables(c1: number, c2: number, radius: number): [number, number] {
  const clamp = (t: number): number => Math.min(0.9999, Math.max(-0.9999, t));
  const q = clamp(c2 / (radius * radius));
  return [Math.atanh(q), Math.atanh(clamp(c1 / radius / (1 + q)))];
}

/** Monic second-order factors of a polynomial, and one first-order factor for an odd degree. */
function sections(fn: string, coefficients: readonly number[], shrink: number): [number, number][] {
  const degree = coefficients.length - 1;
  const monic = coefficients.map((v) => v / coefficients[0]);
  const roots = degree === 0 ? [] : polyRootsAberth(monic);
  if (!coefficients.every(Number.isFinite) || roots.length !== degree) {
    throw new NumericError(`${fn}: the start filter has no full order`);
  }
  const inside = (r: number): number => (r > shrink ? Math.min(shrink, 1 / r) : r);
  const pairs = roots
    .filter((z) => z.im > 0)
    .map((z): [number, number] => {
      const r = Math.hypot(z.re, z.im);
      const s = shrink < Infinity ? inside(r) / r : 1;
      return [-2 * z.re * s, r * r * s * s];
    });
  const real = roots
    .filter((z) => z.im === 0)
    .map((z) => (shrink < Infinity && z.re !== 0 ? Math.sign(z.re) * inside(Math.abs(z.re)) : z.re))
    .sort((p, q) => p - q);
  while (real.length > 1) {
    const [p, q] = [real.shift() ?? 0, real.pop() ?? 0];
    pairs.push([-(p + q), p * q]);
  }
  if (real.length === 1) pairs.push([-real[0], 0]);
  return pairs;
}

const expand = (list: readonly (readonly [number, number])[], degree: number): number[] =>
  list.reduce<number[]>((p, [c1, c2]) => realPolyMul(p, [1, c1, c2]), [1]).slice(0, degree + 1);

/** Minimum-phase response with the desired magnitude, linear across the bands without a goal. */
function minimumPhaseGoal(grid: Grid): { re: number; im: number }[] {
  const size = 2048;
  const peak = Math.max(...grid.desired.map(Math.abs));
  const log = new Float64Array(size);
  let i = 0;
  for (let k = 0; k <= size / 2; k++) {
    const w = (2 * Math.PI * k) / size;
    while (i < grid.w.length && grid.w[i] < w) i++;
    let m = grid.desired[Math.min(i, grid.w.length - 1)];
    if (i > 0 && i < grid.w.length && grid.w[i] > grid.w[i - 1]) {
      const t = (w - grid.w[i - 1]) / (grid.w[i] - grid.w[i - 1]);
      m = grid.desired[i - 1] + t * (grid.desired[i] - grid.desired[i - 1]);
    }
    log[k] = Math.log(Math.max(Math.abs(m), 1e-2 * peak));
    if (k > 0) log[size - k] = log[k];
  }
  const cepstrum = fftExactFloat64(log, undefined, true).real;
  return grid.w.map((w) => {
    let [re, im] = [cepstrum[0], 0];
    for (let k = 1; k < size / 2; k++) {
      re += 2 * cepstrum[k] * Math.cos(k * w);
      im -= 2 * cepstrum[k] * Math.sin(k * w);
    }
    return { re: Math.exp(re) * Math.cos(im), im: Math.exp(re) * Math.sin(im) };
  });
}

/** Squared magnitudes of `1 + c1 z^-1 + c2 z^-2` at the frequencies, multiplied into `out`. */
function applySection(
  out: Float64Array,
  cos: Float64Array,
  c1: number,
  c2: number,
  invert: boolean
): void {
  // |1 + c1 z^-1 + c2 z^-2|² = (1 - c2)² + c1² + 2 c1 (1 + c2) cos w + 4 c2 cos² w
  const constant = (1 - c2) * (1 - c2) + c1 * c1;
  const linear = 2 * c1 * (1 + c2);
  for (let i = 0; i < out.length; i++) {
    const m = Math.max(0, constant + cos[i] * (linear + 4 * c2 * cos[i]));
    out[i] = invert ? out[i] / m : out[i] * m;
  }
}

/** The magnitude design behind {@link iirlpnorm} and {@link firlpnorm}. */
function magnitudeDesign(
  fn: string,
  n: number,
  d: number,
  grid: Grid,
  norms: readonly number[],
  radius: number,
  minphase: boolean,
  initial?: BaFilter
): LpNormFilter {
  if (grid.desired.some((v) => v < 0)) throw new RangeError(`${fn}: a must not be negative`);
  if (!grid.desired.some((v) => v > 0)) throw new RangeError(`${fn}: a must not be 0 everywhere`);
  const start =
    initial ??
    invfreqz(minimumPhaseGoal(grid), grid.w, n, d, { weights: grid.weight.map((v) => v * v) });
  if (start.b.length !== n + 1 || start.a.length !== d + 1) {
    throw new RangeError(`${fn}: the initial filter must have the orders ${n} and ${d}`);
  }
  const gain = start.b[0] / start.a[0];
  if (!(Math.abs(gain) > 0)) throw new RangeError(`${fn}: the first coefficients must not be 0`);
  const zeros = sections(fn, start.b, minphase ? 0.9999 : Infinity);
  const poles = sections(fn, start.a, 0.98 * radius);
  const [oddZeros, oddPoles] = [n % 2 === 1, d % 2 === 1];

  // Variables: gain, then two per section, one for a first-order section
  const encode = (list: [number, number][], odd: boolean, r: number | undefined): number[] =>
    list.flatMap(([c1, c2], i) => {
      if (odd && i === list.length - 1) return [r === undefined ? c1 : Math.atanh(c1 / r)];
      return r === undefined ? [c1, c2] : boundedVariables(c1, c2, r);
    });
  const decode = (
    x: readonly number[],
    count: number,
    odd: boolean,
    r: number | undefined
  ): [number, number][] =>
    Array.from({ length: count }, (_, i) => {
      const [u, v] = [x[2 * i], x[2 * i + 1]];
      if (odd && i === count - 1) return [r === undefined ? u : r * Math.tanh(u), 0];
      return r === undefined ? [u, v] : boundedSection(u, v, r);
    });
  const zeroRadius = minphase ? 1 : undefined;
  const x0 = [1, ...encode(zeros, oddZeros, zeroRadius), ...encode(poles, oddPoles, radius)];
  const split = 1 + n;
  const unpack = (
    x: readonly number[]
  ): { zeros: [number, number][]; poles: [number, number][] } => ({
    zeros: decode(x.slice(1, split), zeros.length, oddZeros, zeroRadius),
    poles: decode(x.slice(split), poles.length, oddPoles, radius),
  });
  const cos = Float64Array.from(grid.w, Math.cos);
  const error = (x: readonly number[]): Float64Array => {
    const s = unpack(x);
    const power = new Float64Array(cos.length).fill((gain * x[0]) ** 2);
    for (const [c1, c2] of s.zeros) applySection(power, cos, c1, c2, false);
    for (const [c1, c2] of s.poles) applySection(power, cos, c1, c2, true);
    return power.map((v, i) => grid.weight[i] * (Math.sqrt(v) - grid.desired[i]));
  };
  const best = minimizeNorm(fn, error, x0, norms);
  if (!Number.isFinite(best.error)) throw new NumericError(`${fn}: the start filter is not usable`);
  const s = unpack(best.x);
  const scale = Math.abs(gain * best.x[0]);
  return {
    b: expand(s.zeros, n).map((v) => v * scale),
    a: expand(s.poles, d),
    error: best.error,
  };
}

/**
 * IIR filter with the best magnitude response in the least p-th norm, matching MATLAB `iirlpnorm(n,
 * d, f, edges, a, w, p, dens)`.
 *
 * The desired magnitude is linear between the points `f`. Only the frequencies within the bands
 * `edges` count. The numerator and the denominator may have different orders, and all poles are
 * inside the unit circle. The problem has local minima: the search starts from a least-squares
 * filter for the minimum-phase response, or from `initial`.
 *
 * @param n - Numerator order
 * @param d - Denominator order
 * @param f - Frequencies in increasing order, as fractions of the Nyquist frequency
 * @param edges - Band edges in pairs; each is also a point of `f`
 * @param a - Desired magnitude at each point of `f`
 * @param w - Weight at each point of `f` (default 1)
 * @param opts - {@link IirLpNormOptions}
 * @example
 * iirlpnorm(4, 6, [0, 0.4, 0.5, 1], [0, 0.4, 0.5, 1], [1, 1, 0, 0], [1, 1, 10, 10]);
 */
export function iirlpnorm(
  n: number,
  d: number,
  f: SignalInput,
  edges: SignalInput,
  a: SignalInput,
  w?: SignalInput,
  opts?: IirLpNormOptions
): LpNormFilter {
  return iirDesign('iirlpnorm', n, d, f, edges, a, w, opts);
}

function iirDesign(
  fn: string,
  n: number,
  d: number,
  f: SignalInput,
  edges: SignalInput,
  a: SignalInput,
  w: SignalInput | undefined,
  opts: IirLpNormOptions | undefined
): LpNormFilter {
  const o = checkOptions(fn, opts, ['p', 'density', 'radius', 'initial']);
  integerInRange(fn, 'n', n, 0, 60);
  integerInRange(fn, 'd', d, 1, 60);
  const density = integerInRange(fn, 'density', o.density ?? 20, 4, 200);
  const radius = positiveNumber(fn, 'radius', o.radius ?? 0.999999);
  if (!(radius < 1)) throw new RangeError(`${fn}: radius must be below 1 (got ${radius})`);
  const grid = readGrid(fn, f, edges, a, w, density * (n + d + 1));
  return magnitudeDesign(fn, n, d, grid, readNorms(fn, o.p), radius, false, o.initial);
}

/**
 * IIR filter with the best magnitude response in the least p-th norm and a bound on the radius of
 * the poles, matching MATLAB `iirlpnormc(n, d, f, edges, a, w, radius, p, dens)`. The other arguments
 * are those of {@link iirlpnorm}.
 *
 * @param n - Numerator order
 * @param d - Denominator order
 * @param f - Frequencies in increasing order, as fractions of the Nyquist frequency
 * @param edges - Band edges in pairs
 * @param a - Desired magnitude at each point of `f`
 * @param w - Weight at each point of `f`, or `undefined` for 1
 * @param radius - Largest radius of a pole, in `(0, 1)`
 * @param opts - {@link IirLpNormOptions} without `radius`
 */
export function iirlpnormc(
  n: number,
  d: number,
  f: SignalInput,
  edges: SignalInput,
  a: SignalInput,
  w: SignalInput | undefined,
  radius: number,
  opts?: Omit<IirLpNormOptions, 'radius'>
): LpNormFilter {
  const fn = 'iirlpnormc';
  const o = checkOptions(fn, opts, ['p', 'density', 'initial']);
  return iirDesign(fn, n, d, f, edges, a, w, {
    ...o,
    radius: positiveNumber(fn, 'radius', radius),
  });
}

/**
 * FIR filter with the best magnitude response in the least p-th norm, matching MATLAB `firlpnorm(n, f,
 * edges, a, w, p, dens)`. The phase is free, so the filter needs a lower order than a linear-phase
 * filter.
 *
 * @param n - Filter order
 * @param f - Frequencies in increasing order, as fractions of the Nyquist frequency
 * @param edges - Band edges in pairs; each is also a point of `f`
 * @param a - Desired magnitude at each point of `f`
 * @param w - Weight at each point of `f` (default 1)
 * @param opts - {@link FirLpNormOptions}
 */
export function firlpnorm(
  n: number,
  f: SignalInput,
  edges: SignalInput,
  a: SignalInput,
  w?: SignalInput,
  opts?: FirLpNormOptions
): { b: number[]; error: number } {
  const fn = 'firlpnorm';
  const o = checkOptions(fn, opts, ['p', 'density', 'minphase']);
  integerInRange(fn, 'n', n, 1, 100);
  const density = integerInRange(fn, 'density', o.density ?? 20, 4, 200);
  const minphase = o.minphase ?? false;
  if (typeof minphase !== 'boolean') throw new TypeError(`${fn}: minphase must be a boolean`);
  const grid = readGrid(fn, f, edges, a, w, density * (n + 1));
  const { b, error } = magnitudeDesign(fn, n, 0, grid, readNorms(fn, o.p), 0.5, minphase);
  return { b, error };
}

/** Options for {@link iirgrpdelay}. */
export interface GroupDelayOptions extends LpNormOptions {
  /** Largest radius of a pole, in `(0, 1)` (default 0.999999). */
  radius?: number;
}

/**
 * Allpass filter whose group delay approximates a given one up to a constant, matching MATLAB `[num,
 * den, tau] = iirgrpdelay(n, f, edges, a, w, radius, p, dens)`. In cascade it equalizes the group
 * delay of another filter: take `a = max(gd) - gd` for the group delay `gd` of that filter.
 *
 * @param n - Filter order, even
 * @param f - Frequencies in increasing order, as fractions of the Nyquist frequency
 * @param edges - Band edges in pairs; each is also a point of `f`
 * @param a - Wanted group delay in samples at each point of `f`; only its shape counts
 * @param w - Weight at each point of `f` (default 1)
 * @param opts - {@link GroupDelayOptions}
 * @returns `b`, `a`, the constant `tau` and the norm of the error
 */
export function iirgrpdelay(
  n: number,
  f: SignalInput,
  edges: SignalInput,
  a: SignalInput,
  w?: SignalInput,
  opts?: GroupDelayOptions
): GroupDelayFilter {
  const fn = 'iirgrpdelay';
  const o = checkOptions(fn, opts, ['p', 'density', 'radius']);
  integerInRange(fn, 'n', n, 2, 40);
  if (n % 2 !== 0) throw new RangeError(`${fn}: the order n must be even (got ${n})`);
  const density = integerInRange(fn, 'density', o.density ?? 20, 4, 200);
  const radius = positiveNumber(fn, 'radius', o.radius ?? 0.999999);
  if (!(radius < 1)) throw new RangeError(`${fn}: radius must be below 1 (got ${radius})`);
  const grid = readGrid(fn, f, edges, a, w, density * (n + 1));
  const norms = readNorms(fn, o.p);
  assertLoopOrder(fn, 'frequencies', grid.w.length, 100_000);
  const count = n / 2;
  const trig = grid.w.map((v) => [Math.cos(v), Math.sin(v), Math.cos(2 * v), Math.sin(2 * v)]);
  const decode = (x: readonly number[]): [number, number][] =>
    Array.from({ length: count }, (_, i) => boundedSection(x[2 * i], x[2 * i + 1], radius));
  const error = (x: readonly number[]): Float64Array => {
    const list = decode(x);
    const tau = x[n];
    return Float64Array.from(trig, ([c, s, cc, ss], i) => {
      let delay = 0;
      for (const [c1, c2] of list) {
        // Group delay of z^-2 D(1/z) / D(z) with D = 1 + c1 z^-1 + c2 z^-2: 2 - 2 Re(D' / D)
        const [re, im] = [1 + c1 * c + c2 * cc, -c1 * s - c2 * ss];
        const [dr, di] = [c1 * c + 2 * c2 * cc, -c1 * s - 2 * c2 * ss];
        delay += 2 - (2 * (dr * re + di * im)) / (re * re + im * im);
      }
      return grid.weight[i] * (delay - tau - grid.desired[i]);
    });
  };
  // Poles at equal distances over the bands; the radius sets the width of each delay peak.
  let best: { x: number[]; error: number } | undefined;
  for (const r of [0.5, 0.7, 0.85]) {
    const start: number[] = [];
    for (let i = 0; i < count; i++) {
      const w0 = grid.w[Math.floor(((i + 0.5) * grid.w.length) / count)];
      const size = Math.min(r, 0.95 * radius);
      start.push(...boundedVariables(-2 * size * Math.cos(w0), size * size, radius));
    }
    start.push(0);
    const mean = error(start).reduce((s, v, i) => s + v / grid.weight[i], 0) / grid.w.length;
    start[n] = mean;
    const first = minimizeNorm(fn, error, start, [norms[0]]);
    if (best === undefined || first.error < best.error) best = first;
  }
  if (best === undefined || !Number.isFinite(best.error)) {
    throw new NumericError(`${fn}: no start filter`);
  }
  const result = norms.length > 1 ? minimizeNorm(fn, error, best.x, norms.slice(1)) : best;
  const den = expand(decode(result.x), n);
  return { b: den.slice().reverse(), a: den, tau: result.x[n], error: result.error };
}

/**
 * IIR filter for a given complex frequency response with the smallest weighted square error, the
 * design method `'iirls'` of MATLAB: Gauss-Newton iterations on `Σ w |B/A - h|²` that keep the filter
 * stable, from the start of {@link invfreqz}.
 *
 * @param nb - Numerator order
 * @param na - Denominator order
 * @param f - Frequencies as fractions of the Nyquist frequency
 * @param h - Desired response at each frequency: numbers or complex values
 * @param w - Weight of each frequency (default 1)
 */
export function iirls(
  nb: number,
  na: number,
  f: SignalInput,
  h: unknown,
  w?: SignalInput
): BaFilter {
  const fn = 'iirls';
  const frequencies = finiteSignal(fn, f, 'f', 1);
  if (frequencies.some((v) => v < 0 || v > 1))
    throw new RangeError(`${fn}: f must be within [0, 1]`);
  return invfreqz(
    h,
    frequencies.map((v) => Math.PI * v),
    nb,
    na,
    {
      weights: w === undefined ? undefined : finiteSignal(fn, w, 'w'),
      iterations: 200,
      tolerance: 1e-13,
    }
  );
}
