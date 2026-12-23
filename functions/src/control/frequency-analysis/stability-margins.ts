/**
 * Stability margins with frequencies, feedback sectors, and constant closed-loop
 * grid lines for Nyquist and Nichols charts.
 *
 * @packageDocumentation
 */

import { allmargin } from '../frequency.js';
import { cAbs, ctrlCDiv } from '../linalg-helpers.js';
import { type LtiModel, type LtiModelInput, TransferFunctionModel, toLtiModel } from '../models.js';
import type { ComplexPoint } from '../types.js';
import { hasDelay } from '../system-kernels/model-access.js';
import { DelayStateSpaceModel } from '../model-data/delays.js';
import { peakGain } from './extremal-gains.js';
import { invertMatrix, scaleMat } from '../linalg-helpers.js';
import { isStableMatrix } from '../system-kernels/equations.js';

/** Sign of the feedback loop around an open-loop system. */
export type FeedbackType = 'negative' | 'positive' | 'none';

/** Options of the margin functions. */
export interface MarginOptions {
  /** Loop sign (default `'negative'`); `'positive'` measures margins against the point `+1`. */
  feedbackType?: 'negative' | 'positive';
}

/** One stability margin with its crossover frequency. */
export interface StabilityMargin {
  /** Crossover frequency in rad/s. */
  frequency: number;
  /** Gain margin as a ratio, or phase margin in radians. */
  margin: number;
}

/** Result of {@link gainPhaseMargins}. */
export interface GainPhaseMarginsResult {
  /** Gain margins at the phase crossovers. */
  gain: StabilityMargin[];
  /** Phase margins at the gain crossovers. */
  phase: StabilityMargin[];
}

/** Segment of a stability margin in the Nyquist plane. */
export interface StabilityMarginMarker {
  /** `'gain'` or `'phase'`. */
  kind: 'gain' | 'phase';
  /** Crossover frequency in rad/s. */
  frequency: number;
  /** Margin value: ratio for `'gain'`, radians for `'phase'`. */
  margin: number;
  /** Response at the crossover. */
  response: ComplexPoint;
  /** Critical point `-1` (or `+1` with positive feedback). */
  critical: ComplexPoint;
}

/** Sector bounds `k1 <= phi(y)/y <= k2` of a static nonlinearity. */
export type SectorBounds = readonly [number, number];

/** Critical region of a feedback sector in the Nyquist plane. */
export interface SectorRegion {
  /** `'disk'`: avoid the inside; `'halfPlane'`: avoid `Re <= boundary`; `'outsideDisk'`: stay inside. */
  kind: 'disk' | 'halfPlane' | 'outsideDisk';
  /** Center on the real axis (disks). */
  center: number;
  /** Radius (disks). */
  radius: number;
  /** Boundary of the half plane (`k1 = 0`). */
  boundary: number;
}

/** Result of {@link feedbackSector}. */
export interface FeedbackSectorResult {
  /** Critical region. */
  region: SectorRegion;
  /** `true` when the circle criterion proves absolute stability of the loop. */
  stable: boolean;
}

/** One grid line of a Nyquist or Nichols chart. */
export interface ChartGridLine {
  /** `'magnitude'` (constant `|T|`) or `'phase'` (constant `arg T`). */
  kind: 'magnitude' | 'phase';
  /** Level: decibels for magnitude lines, degrees for phase lines. */
  level: number;
  /** Horizontal coordinates: real part (Nyquist) or open-loop phase in degrees (Nichols). */
  x: number[];
  /** Vertical coordinates: imaginary part (Nyquist) or open-loop magnitude in dB (Nichols). */
  y: number[];
}

/** Options of {@link nyquistGridLines} and {@link nicholsGridLines}. */
export interface GridLineOptions {
  /** Closed-loop magnitudes in dB (defaults: usual chart levels). */
  magnitudes?: readonly number[];
  /** Closed-loop phases in degrees (defaults: usual chart levels). */
  phases?: readonly number[];
  /** Points per line (default 181). */
  points?: number;
}

/** Open loop as the negative-feedback loop gain, delays kept. */
function loopTransfer(
  sys: LtiModelInput | DelayStateSpaceModel,
  options: MarginOptions,
  name: string
): TransferFunctionModel | DelayStateSpaceModel {
  const type = options.feedbackType ?? 'negative';
  if (type !== 'negative' && type !== 'positive') {
    throw new RangeError(
      `${name}: feedbackType must be 'negative' or 'positive', got '${String(type)}'`
    );
  }
  const model = sys instanceof DelayStateSpaceModel ? sys : toLtiModel(sys, 'any', name);
  if (model.inputs !== 1 || model.outputs !== 1) {
    throw new RangeError(`${name}: the system must be single-input single-output`);
  }
  const g = model instanceof DelayStateSpaceModel ? model : model.toTf();
  return type === 'negative' ? g : g.scale(-1);
}

/**
 * Gain margins and their frequencies (Mathematica `GainMargins`).
 *
 * @param sys - SISO open-loop system; input, output and internal delays are exact
 * @param options - `{ feedbackType }`
 * @returns One `{ frequency, margin }` per phase crossover; `margin` is a gain ratio
 *
 * @example
 * gainMargins(tf([1], [1, 3, 3, 1])); // => [{ frequency: sqrt(3), margin: 8 }]
 */
export function gainMargins(
  sys: LtiModelInput | DelayStateSpaceModel,
  options: MarginOptions = {}
): StabilityMargin[] {
  const m = allmargin(loopTransfer(sys, options, 'gainMargins'));
  return m.gmFrequency.map((frequency, i) => ({ frequency, margin: m.gainMargin[i] }));
}

/**
 * Phase margins and their frequencies (Mathematica `PhaseMargins`).
 *
 * @param sys - SISO open-loop system; input, output and internal delays are exact
 * @param options - `{ feedbackType }`
 * @returns One `{ frequency, margin }` per gain crossover; `margin` is in radians
 *
 * @example
 * phaseMargins(tf([1], [1, 0])); // => [{ frequency: 1, margin: pi / 2 }]
 */
export function phaseMargins(
  sys: LtiModelInput | DelayStateSpaceModel,
  options: MarginOptions = {}
): StabilityMargin[] {
  const m = allmargin(loopTransfer(sys, options, 'phaseMargins'));
  return m.pmFrequency.map((frequency, i) => ({
    frequency,
    margin: (m.phaseMargin[i] * Math.PI) / 180,
  }));
}

/**
 * Gain and phase margins together (Mathematica `GainPhaseMargins`).
 *
 * @param sys - SISO open-loop system; input, output and internal delays are exact
 * @param options - `{ feedbackType }`
 * @returns `{ gain, phase }`; see {@link gainMargins} and {@link phaseMargins}
 *
 * @example
 * gainPhaseMargins(tf([4], [1, 3, 3, 1])).gain[0].margin; // => 2
 */
export function gainPhaseMargins(
  sys: LtiModelInput | DelayStateSpaceModel,
  options: MarginOptions = {}
): GainPhaseMarginsResult {
  return { gain: gainMargins(sys, options), phase: phaseMargins(sys, options) };
}

/**
 * Stability margins as points of the Nyquist plane (data behind Mathematica's
 * `StabilityMargins` plot option).
 *
 * @param sys - SISO open-loop system; input, output and internal delays are exact
 * @param options - `{ feedbackType }`
 * @returns One marker per margin, with the response at the crossover and the critical point
 *
 * @example
 * stabilityMargins(tf([4], [1, 3, 3, 1])).find((m) => m.kind === 'gain').response.re; // => -0.5
 */
export function stabilityMargins(
  sys: LtiModelInput | DelayStateSpaceModel,
  options: MarginOptions = {}
): StabilityMarginMarker[] {
  const sign = options.feedbackType === 'positive' ? -1 : 1;
  const critical = { re: -sign, im: 0 };
  const { gain, phase } = gainPhaseMargins(sys, options);
  return [
    ...gain.map(({ frequency, margin }) => ({
      kind: 'gain' as const,
      frequency,
      margin,
      response: { re: -sign / margin, im: 0 },
      critical,
    })),
    ...phase.map(({ frequency, margin }) => ({
      kind: 'phase' as const,
      frequency,
      margin,
      response: { re: -sign * Math.cos(margin), im: -sign * Math.sin(margin) },
      critical,
    })),
  ];
}

/**
 * Critical region and circle criterion for a loop with a sector-bounded nonlinearity
 * (data behind Mathematica's `FeedbackSector` plot option).
 *
 * The loop is `u = -phi(y)` with `k1 <= phi(y)/y <= k2`. For `0 < k1 < k2` the Nyquist
 * curve must keep out of the disk through `-1/k1` and `-1/k2`; for `k1 = 0` it must stay to
 * the right of `-1/k2`; for `k1 < 0 < k2` it must stay inside the disk. `stable` is the
 * verdict of the circle criterion (sufficient, not necessary).
 *
 * @param sys - SISO linear part of the loop
 * @param sector - `[k1, k2]` with `k1 < k2`; `k2` may be `Infinity`
 * @returns `{ region, stable }`
 *
 * @example
 * feedbackSector(tf([1], [1, 1]), [1, 3]).region; // disk, center -2/3, radius 1/3
 */
export function feedbackSector(sys: LtiModelInput, sector: SectorBounds): FeedbackSectorResult {
  const name = 'feedbackSector';
  const model = toLtiModel(sys, 'any', name);
  if (model.inputs !== 1 || model.outputs !== 1) {
    throw new RangeError('feedbackSector: the system must be single-input single-output');
  }
  if (hasDelay(model)) throw new RangeError('feedbackSector: models with delays are not supported');
  if (!Array.isArray(sector) || sector.length !== 2) {
    throw new TypeError('feedbackSector: the sector must be [k1, k2]');
  }
  const [k1, k2] = sector;
  if (!Number.isFinite(k1) || typeof k2 !== 'number' || !(k2 > k1)) {
    throw new RangeError(`feedbackSector: the sector needs finite k1 < k2, got [${k1}, ${k2}]`);
  }
  const inv = (k: number): number => (k === Number.POSITIVE_INFINITY ? 0 : -1 / k);
  let region: SectorRegion;
  if (k1 === 0 || k2 === 0) {
    region = {
      kind: 'halfPlane',
      center: Number.NaN,
      radius: Number.POSITIVE_INFINITY,
      boundary: k1 === 0 ? inv(k2) : inv(k1),
    };
  } else {
    region = {
      kind: k1 < 0 && k2 > 0 ? 'outsideDisk' : 'disk',
      center: (inv(k1) + inv(k2)) / 2,
      radius: Math.abs(inv(k1) - inv(k2)) / 2,
      boundary: Number.NaN,
    };
  }
  return { region, stable: circleCriterion(model, k1, k2) };
}

/** Circle criterion through the small-gain form of the sector loop. */
function circleCriterion(model: LtiModel, k1: number, k2: number): boolean {
  const g = model.toSs();
  const n = g.states;
  // Loop shift by the sector center c: |H| < 1/r with H = G/(1 + c G) and r = (k2 - k1)/2.
  if (k2 === Number.POSITIVE_INFINITY) {
    // Infinite sector: G/(1 + k1 G) must be strictly positive real.
    const loop = 1 + k1 * g.D[0][0];
    if (loop === 0) return false;
    const h = g.toTf().feedback(k1 === 0 ? 0 : k1);
    if (!h.poles().every((z) => (h.dt === 0 ? z.re < 0 : cAbs(z) < 1))) return false;
    // Re H > 0 at every frequency if and only if |(1 - H)/(1 + H)| < 1.
    const w = h.toSs();
    const d = 1 + w.D[0][0];
    if (d <= 0) return false;
    const A = w.A.map((r, i) => r.map((v, j) => v - (w.B[i][0] * w.C[0][j]) / d));
    if (!isStableMatrix(A, w.dt)) return false;
    const T = {
      A,
      B: scaleMat(w.B, 1 / d),
      C: scaleMat(w.C, -2 / d),
      D: [[2 / d - 1]],
    };
    return peakGain(T, w.dt, 0, Number.POSITIVE_INFINITY, 1e-9, 'feedbackSector').gpeak < 1;
  }
  const c = (k1 + k2) / 2;
  const r = (k2 - k1) / 2;
  const loop = 1 + c * g.D[0][0];
  if (loop === 0) return false;
  const inv = invertMatrix([[loop]], 'feedbackSector')[0][0];
  const A = g.A.map((row, i) => row.map((v, j) => v - c * inv * g.B[i][0] * g.C[0][j]));
  if (n > 0 && !isStableMatrix(A, g.dt)) return false;
  const H = {
    A,
    B: scaleMat(g.B, inv),
    C: scaleMat(g.C, inv),
    D: [[inv * g.D[0][0]]],
  };
  return (
    peakGain(H, g.dt, 0, Number.POSITIVE_INFINITY, 1e-9, 'feedbackSector').gpeak * r < 1 - 1e-12
  );
}

function gridOptions(
  options: GridLineOptions,
  magnitudes: readonly number[],
  phases: readonly number[],
  name: string
): { mags: number[]; phis: number[]; points: number } {
  const points = options.points ?? 181;
  if (!Number.isInteger(points) || points < 3) {
    throw new RangeError(`${name}: points must be an integer >= 3, got ${String(points)}`);
  }
  const read = (
    v: readonly number[] | undefined,
    d: readonly number[],
    label: string
  ): number[] => {
    const out = v === undefined ? [...d] : [...v];
    if (out.some((x) => typeof x !== 'number' || !Number.isFinite(x))) {
      throw new RangeError(`${name}: ${label} must be finite numbers`);
    }
    return out;
  };
  return {
    mags: read(options.magnitudes, magnitudes, 'magnitudes'),
    phis: read(options.phases, phases, 'phases'),
    points,
  };
}

/**
 * Constant-magnitude (M) and constant-phase (N) lines of the closed loop
 * `T = L/(1 + L)` in the Nyquist plane (Mathematica `NyquistGridLines`).
 *
 * The M circle of magnitude `M` has center `-M^2/(M^2 - 1)` and radius `M/|M^2 - 1|`; at
 * 0 dB it is the vertical line `Re L = -1/2`. The phase line of `phi` is the circle through
 * `0` and `-1` with center `(-1/2, 1/(2 tan phi))`.
 *
 * @param options - Levels in dB and degrees, and points per line
 * @returns Grid lines with `x = Re L`, `y = Im L`
 *
 * @example
 * nyquistGridLines({ magnitudes: [0], phases: [] })[0].x[0]; // => -0.5
 */
export function nyquistGridLines(options: GridLineOptions = {}): ChartGridLine[] {
  const { mags, phis, points } = gridOptions(
    options,
    [-20, -10, -6, -4, -2, 0, 2, 4, 6, 10, 20],
    [],
    'nyquistGridLines'
  );
  const circle = (cx: number, cy: number, r: number): { x: number[]; y: number[] } => {
    const t = Array.from({ length: points }, (_, k) => (2 * Math.PI * k) / (points - 1));
    return { x: t.map((a) => cx + r * Math.cos(a)), y: t.map((a) => cy + r * Math.sin(a)) };
  };
  const lines: ChartGridLine[] = mags.map((level) => {
    const M = 10 ** (level / 20);
    if (level === 0) {
      const y = Array.from({ length: points }, (_, k) => -10 + (20 * k) / (points - 1));
      return { kind: 'magnitude', level, x: y.map(() => -0.5), y };
    }
    const q = M * M - 1;
    return { kind: 'magnitude', level, ...circle(-(M * M) / q, 0, M / Math.abs(q)) };
  });
  for (const level of phis) {
    const N = Math.tan((level * Math.PI) / 180);
    if (Math.abs(N) < 1e-12) {
      const x = Array.from({ length: points }, (_, k) => -10 + (20 * k) / (points - 1));
      lines.push({ kind: 'phase', level, x, y: x.map(() => 0) });
      continue;
    }
    lines.push({
      kind: 'phase',
      level,
      ...circle(-0.5, 1 / (2 * N), Math.hypot(0.5, 1 / (2 * N))),
    });
  }
  return lines;
}

/**
 * Constant closed-loop magnitude and phase lines of the Nichols chart
 * (Mathematica `NicholsGridLines`).
 *
 * Every point satisfies `T = L/(1 + L)` with the given `|T|` or `arg T`; the open-loop
 * phase is wrapped into `[-360, 0]` degrees.
 *
 * @param options - Levels in dB and degrees, and points per line
 * @returns Grid lines with `x` = open-loop phase (degrees), `y` = open-loop magnitude (dB)
 *
 * @example
 * nicholsGridLines({ magnitudes: [6], phases: [] })[0].level; // => 6
 */
export function nicholsGridLines(options: GridLineOptions = {}): ChartGridLine[] {
  const { mags, phis, points } = gridOptions(
    options,
    [-40, -20, -12, -6, -3, -1, 0, 0.25, 0.5, 1, 3, 6],
    [-359, -330, -300, -270, -240, -210, -180, -150, -120, -90, -60, -30, -10, -1],
    'nicholsGridLines'
  );
  // L = T/(1 - T); the open-loop point follows from the closed-loop value.
  const place = (T: ComplexPoint): { x: number; y: number } | undefined => {
    const den = { re: 1 - T.re, im: -T.im };
    if (cAbs(den) < 1e-12) return undefined;
    const L = ctrlCDiv(T, den);
    let x = (Math.atan2(L.im, L.re) * 180) / Math.PI;
    if (x > 0) x -= 360;
    return { x, y: 20 * Math.log10(cAbs(L)) };
  };
  const line = (
    kind: 'magnitude' | 'phase',
    level: number,
    samples: ComplexPoint[]
  ): ChartGridLine => {
    const pts = samples.map(place).filter((p): p is { x: number; y: number } => p !== undefined);
    return { kind, level, x: pts.map((p) => p.x), y: pts.map((p) => p.y) };
  };
  return [
    ...mags.map((level) => {
      const M = 10 ** (level / 20);
      return line(
        'magnitude',
        level,
        Array.from({ length: points }, (_, k) => {
          const a = (-2 * Math.PI * (k + 0.5)) / points;
          return { re: M * Math.cos(a), im: M * Math.sin(a) };
        })
      );
    }),
    ...phis.map((level) => {
      const a = (level * Math.PI) / 180;
      return line(
        'phase',
        level,
        Array.from({ length: points }, (_, k) => {
          // Closed-loop magnitudes from -100 dB to 60 dB.
          const M = 10 ** ((-100 + (160 * k) / (points - 1)) / 20);
          return { re: M * Math.cos(a), im: M * Math.sin(a) };
        })
      );
    }),
  ];
}
