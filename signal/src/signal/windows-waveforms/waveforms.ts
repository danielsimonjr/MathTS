/**
 * Test waveform generators (scipy.signal.waveforms parity).
 *
 * Phase offsets `phi` are in radians (scipy takes degrees for chirp/sweep_poly).
 *
 * @packageDocumentation
 */
import {
  assertAllocSize,
  numberVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { signalVectorFunction } from '@danielsimonjr/mathts-geometry/internal';

type Vec = readonly number[] | Float64Array;
const TWO_PI = 2 * Math.PI;

/** Frequency sweep method for {@link chirp}. */
export type ChirpMethod =
  'linear' | 'quadratic' | 'logarithmic' | 'hyperbolic' | 'lin' | 'quad' | 'log' | 'hyp';

/** Options for {@link chirp}. */
export interface ChirpOptions {
  /** Sweep law (default `'linear'`). */
  method?: ChirpMethod;
  /** Phase offset in radians by default, or degrees when `phiUnits: 'deg'` (default `0`). */
  phi?: number;
  /** Units for `phi`: `'rad'` (default, backward-compatible) or `'deg'` (SciPy/MATLAB convention). */
  phiUnits?: 'rad' | 'deg';
  /**
   * Quadratic sweep vertex placement (SciPy `vertex_zero`, default `true`).
   * `true` places the parabola vertex at `t = 0`; `false` places it at `t = t1`.
   */
  vertexZero?: boolean;
  /**
   * MATLAB quadratic chirp shape (`'convex'` or `'concave'`).
   * Overrides `vertexZero` when specified: for `f0 <= f1`, `'convex'` puts the vertex at `t = 0`
   * and `'concave'` at `t = t1`; for `f0 > f1`, the mapping reverses.
   */
  shape?: 'convex' | 'concave';
}

/**
 * Cosine chirp sweeping from `f0` at `t = 0` to `f1` at `t = t1` (frequencies in Hz).
 *
 * Supports linear, quadratic (both `vertexZero` and MATLAB `'convex'`/`'concave'` shapes),
 * logarithmic, and hyperbolic sweeps, plus phase offset `phi` in radians (default) or degrees
 * (`phiUnits: 'deg'`).
 *
 * @example
 * chirp([0], 1, 1, 10); // [1]
 */
export const chirp = /* @__PURE__ */ signalVectorFunction(
  'chirp',
  ['any, number, number, number', 'any, number, number, number, Object | undefined'],
  (t: Vec, f0: number, t1: number, f1: number, opts?: ChirpOptions): number[] => {
    if (!Number.isFinite(f0) || !Number.isFinite(f1)) {
      throw new RangeError('chirp: f0 and f1 must be finite numbers');
    }
    if (!Number.isFinite(t1) || !(t1 > 0)) {
      throw new RangeError(`chirp: t1 must be finite and > 0, got ${t1}`);
    }
    const method = opts?.method ?? 'linear';
    const rawPhi = opts?.phi ?? 0;
    if (typeof rawPhi !== 'number' || !Number.isFinite(rawPhi)) {
      throw new RangeError(`chirp: phi must be a finite number, got ${String(rawPhi)}`);
    }
    const phiUnits = opts?.phiUnits ?? 'rad';
    if (phiUnits !== 'rad' && phiUnits !== 'deg') {
      throw new RangeError(`chirp: phiUnits must be 'rad' or 'deg', got ${String(phiUnits)}`);
    }
    const phi = phiUnits === 'deg' ? (rawPhi * Math.PI) / 180 : rawPhi;

    let vertexZero = opts?.vertexZero ?? true;
    if (opts?.shape !== undefined) {
      if (opts.shape !== 'convex' && opts.shape !== 'concave') {
        throw new RangeError(
          `chirp: shape must be 'convex' or 'concave', got ${String(opts.shape)}`
        );
      }
      vertexZero = f0 <= f1 ? opts.shape === 'convex' : opts.shape === 'concave';
    }

    const cyclesAt = cyclePhase(method, f0, t1, f1, vertexZero);
    return numberVector('chirp', t).map((x) => Math.cos(TWO_PI * cyclesAt(x) + phi));
  }
);

/** Integrated phase in cycles, `f(t)` being the instantaneous frequency. */
function cyclePhase(
  method: ChirpMethod,
  f0: number,
  t1: number,
  f1: number,
  vertexZero: boolean
): (x: number) => number {
  switch (method) {
    case 'linear':
    case 'lin': {
      const k = (f1 - f0) / (2 * t1);
      return (x) => f0 * x + k * x * x;
    }
    case 'quadratic':
    case 'quad': {
      const beta = (f1 - f0) / (t1 * t1);
      if (vertexZero) {
        return (x) => f0 * x + (beta * x * x * x) / 3;
      }
      return (x) => f1 * x + (beta * (Math.pow(t1 - x, 3) - t1 * t1 * t1)) / 3;
    }
    case 'logarithmic':
    case 'log': {
      if (f0 === 0 || f1 === 0 || Math.sign(f0) !== Math.sign(f1)) {
        throw new RangeError('chirp: logarithmic sweep needs non-zero f0, f1 of the same sign');
      }
      if (f0 === f1) return (x) => f0 * x;
      const lnk = Math.log(f1 / f0);
      return (x) => (f0 * t1 * (Math.exp((x / t1) * lnk) - 1)) / lnk;
    }
    case 'hyperbolic':
    case 'hyp': {
      if (f0 === 0 || f1 === 0) {
        throw new RangeError('chirp: hyperbolic sweep needs non-zero f0 and f1');
      }
      if (f0 === f1) return (x) => f0 * x;
      const sing = (-f1 * t1) / (f0 - f1);
      return (x) => -sing * f0 * Math.log(Math.abs(1 - x / sing));
    }
    default:
      throw new Error(`chirp: unknown method '${String(method)}'`);
  }
}

/**
 * Square wave: +1 while frac(t / 2 pi) < duty, otherwise -1.
 */
export const squareWave = /* @__PURE__ */ signalVectorFunction(
  'squareWave',
  ['any', 'any, number | undefined'],
  (t: Vec, duty: number = 0.5): number[] => {
    if (!(duty >= 0 && duty <= 1)) throw new RangeError('squareWave: duty must be in [0, 1]');
    return numberVector('squareWave', t).map((x) => {
      const x2 = x / TWO_PI;
      return x2 - Math.floor(x2) < duty ? 1 : -1;
    });
  }
);

/**
 * Sawtooth wave: -1 at phase 0 rising to +1 at phase 2 pi * width, then falling
 * back. `width = 1` is a rising ramp; `width = 0.5` is a triangle.
 */
export const sawtooth = /* @__PURE__ */ signalVectorFunction(
  'sawtooth',
  ['any', 'any, number | undefined'],
  (t: Vec, width: number = 1): number[] => {
    if (!(width >= 0 && width <= 1)) throw new RangeError('sawtooth: width must be in [0, 1]');
    return numberVector('sawtooth', t).map((x) => {
      const tm = x - TWO_PI * Math.floor(x / TWO_PI);
      if (tm < width * TWO_PI) return tm / (Math.PI * width) - 1;
      return (Math.PI * (1 + width) - tm) / (Math.PI * (1 - width));
    });
  }
);

/**
 * Gaussian-modulated cosine pulse.
 *
 * @param fc - Centre frequency (Hz)
 * @param bw - Fractional bandwidth (default 0.5)
 * @param bwr - Reference level in dB for the bandwidth (default -6)
 */
export const gaussPulse = /* @__PURE__ */ signalVectorFunction(
  'gaussPulse',
  [
    'any, number',
    'any, number, number | undefined',
    'any, number, number | undefined, number | undefined',
  ],
  (t: Vec, fc: number, bw: number = 0.5, bwr: number = -6): number[] => {
    const ref = Math.pow(10, bwr / 20);
    const a = -((Math.PI * fc * bw) ** 2) / (4 * Math.log(ref));
    return numberVector('gaussPulse', t).map(
      (x) => Math.exp(-a * x * x) * Math.cos(TWO_PI * fc * x)
    );
  }
);

/**
 * Discrete unit impulse of length n. `idx` defaults to 0, `'mid'` is floor(n / 2).
 */
export function unitImpulse(n: number, idx: number | 'mid' = 0): number[] {
  if (!Number.isInteger(n) || n < 0) throw new RangeError(`unitImpulse: invalid length ${n}`);
  assertAllocSize('unitImpulse', [n]);
  const pos = idx === 'mid' ? Math.floor(n / 2) : idx;
  if (!Number.isInteger(pos) || pos < 0 || pos >= n) {
    throw new RangeError(`unitImpulse: index ${String(idx)} out of range for length ${n}`);
  }
  const out = new Array<number>(n).fill(0);
  out[pos] = 1;
  return out;
}

/**
 * Cosine with a polynomial instantaneous frequency f(t) = sum_k c_k t^(p-k) Hz.
 * `polyCoeffs` are highest-order first (numpy poly1d order).
 */
export const sweepPoly = /* @__PURE__ */ signalVectorFunction(
  'sweepPoly',
  ['any, any', 'any, any, number | undefined'],
  (t: Vec, polyCoeffs: Vec | VectorMatrix, phi: number = 0): number[] => {
    const coefficients = numberVector('sweepPoly', polyCoeffs);
    if (coefficients.length === 0) throw new RangeError('sweepPoly: polyCoeffs must be non-empty');
    const p = coefficients.length - 1;
    return numberVector('sweepPoly', t).map((x) => {
      let cycles = 0;
      for (let k = 0; k <= p; k++) {
        const power = p - k + 1;
        cycles += (coefficients[k] * Math.pow(x, power)) / power;
      }
      return Math.cos(TWO_PI * cycles + phi);
    });
  }
);
