/**
 * Definite integral interpolation (`IntegralInterpolant` and `integralInterpolant`),
 * mirroring MATLAB's `integralInterpolant(integrand, lower, upper)`.
 *
 * Adaptively subdivides `[lower, upper]` into spectral Chebyshev panels of degree 16,
 * integrates each panel's Chebyshev expansion analytically via the exact Chebyshev
 * antiderivative recurrence, and accumulates running prefix integrals so any query
 * `F(x) = ∫_{lower}^{x} f(t) dt` or sub-integral `∫_{x1}^{x2} f(t) dt` evaluates in
 * `O(log(panels))` time without re-invoking the integrand.
 *
 * @packageDocumentation
 */

import { assertAllowedKeys } from '../differentiation/nd-array-utils.js';
import { checkFiniteLimits } from './adaptive-quad.js';
import { normalizeBreakpoints } from './kronrod-rules.js';

/** Options for {@link integralInterpolant}. */
export interface IntegralInterpolantOptions {
  /** Relative tolerance for adaptive panel refinement (default `1e-10`). */
  relTol?: number;
  /** Absolute tolerance for adaptive panel refinement (default `1e-12`). */
  absTol?: number;
  /** Interior breakpoints where panels are forced to split. */
  waypoints?: readonly number[];
  /** Maximum number of Chebyshev panels allowed (default `4096`). */
  maxPanels?: number;
}

const INTERPOLANT_KEYS: ReadonlySet<string> = new Set([
  'relTol',
  'absTol',
  'waypoints',
  'maxPanels',
]);

// 17 Chebyshev-Lobatto points cos(pi * j / 16) and DCT-I transform table (degree N = 16).
const PANEL_N = 16;
const PANEL_NODES = new Float64Array(PANEL_N + 1);
const PANEL_DCT = new Float64Array((PANEL_N + 1) * (PANEL_N + 1));
for (let j = 0; j <= PANEL_N; j++) {
  PANEL_NODES[j] = Math.cos((Math.PI * j) / PANEL_N);
  for (let k = 0; k <= PANEL_N; k++) {
    PANEL_DCT[k * (PANEL_N + 1) + j] = Math.cos((Math.PI * j * k) / PANEL_N);
  }
}

interface ChebyshevPanel {
  readonly a: number;
  readonly b: number;
  /** Cumulative integral from domain start up to `a`. */
  readonly prefix: number;
  /** Chebyshev coefficients `c_0..c_N` of `f` on `[-1, 1]`. */
  readonly fCoeffs: Float64Array;
  /** Chebyshev coefficients `C_0..C_{N+1}` of the antiderivative `F(t)` with `F(-1) = 0`. */
  readonly antiCoeffs: Float64Array;
  /** Total integral over `[a, b]`. */
  readonly panelIntegral: number;
}

/** Evaluate a Chebyshev series `Σ_{k=0}^{m} c_k T_k(t)` at `t ∈ [-1, 1]` via Clenshaw's algorithm. */
function evalChebyshev(coeffs: Float64Array, t: number): number {
  let b1 = 0;
  let b2 = 0;
  const twoT = 2 * t;
  for (let k = coeffs.length - 1; k >= 1; k--) {
    const b0 = twoT * b1 - b2 + coeffs[k];
    b2 = b1;
    b1 = b0;
  }
  return t * b1 - b2 + coeffs[0];
}

/** Build a single degree-16 Chebyshev panel on `[a, b]` and estimate its truncation error. */
function buildPanel(
  f: (x: number) => number,
  a: number,
  b: number
): { fCoeffs: Float64Array; antiCoeffs: Float64Array; panelIntegral: number; tailError: number } {
  const mid = 0.5 * (a + b);
  const half = 0.5 * (b - a);
  const vals = new Float64Array(PANEL_N + 1);
  for (let j = 0; j <= PANEL_N; j++) {
    vals[j] = f(mid + half * PANEL_NODES[j]);
  }

  // Chebyshev expansion coefficients c_0..c_N such that f(mid + half*t) ≈ Σ_{k=0}^{N} c_k T_k(t)
  const fCoeffs = new Float64Array(PANEL_N + 1);
  const scale = 2 / PANEL_N;
  for (let k = 0; k <= PANEL_N; k++) {
    const rowOff = k * (PANEL_N + 1);
    let sum = 0.5 * (vals[0] + (k % 2 === 0 ? vals[PANEL_N] : -vals[PANEL_N]));
    for (let j = 1; j < PANEL_N; j++) {
      sum += vals[j] * PANEL_DCT[rowOff + j];
    }
    fCoeffs[k] = scale * sum;
  }
  fCoeffs[0] *= 0.5;
  fCoeffs[PANEL_N] *= 0.5;

  // Tail error estimate from the last two Chebyshev coefficients, scaled by half-width
  const tailError = half * (Math.abs(fCoeffs[PANEL_N - 1]) + Math.abs(fCoeffs[PANEL_N]));

  // Exact spectral antiderivative coefficients C_1..C_{N+1} of half * f(t):
  // ∫ T_0 = T_1, ∫ T_1 = T_2/4, ∫ T_k = T_{k+1}/(2(k+1)) - T_{k-1}/(2(k-1))
  const antiCoeffs = new Float64Array(PANEL_N + 2);
  antiCoeffs[1] = half * (fCoeffs[0] - 0.5 * fCoeffs[2]);
  for (let k = 2; k <= PANEL_N - 1; k++) {
    antiCoeffs[k] = (half * (fCoeffs[k - 1] - fCoeffs[k + 1])) / (2 * k);
  }
  antiCoeffs[PANEL_N] = (half * fCoeffs[PANEL_N - 1]) / (2 * PANEL_N);
  antiCoeffs[PANEL_N + 1] = (half * fCoeffs[PANEL_N]) / (2 * (PANEL_N + 1));

  // Choose constant term C_0 so F(-1) = 0: Σ_{k=0}^{N+1} (-1)^k C_k = 0
  let atMinus1 = 0;
  for (let k = 1; k <= PANEL_N + 1; k++) {
    atMinus1 += (k % 2 === 0 ? 1 : -1) * antiCoeffs[k];
  }
  antiCoeffs[0] = -atMinus1;

  // Panel integral is F(+1) = Σ_{k=0}^{N+1} C_k
  let panelIntegral = 0;
  for (let k = 0; k <= PANEL_N + 1; k++) panelIntegral += antiCoeffs[k];

  return { fCoeffs, antiCoeffs, panelIntegral, tailError };
}

/**
 * Reusable piecewise-Chebyshev definite integral interpolant for `F(x) = ∫_{lower}^{x} f(t) dt`.
 *
 * Created via {@link integralInterpolant} (or constructed directly). Supports fast scalar or
 * array queries via {@link evaluate}, sub-interval queries via {@link integrate}, and
 * integrand evaluation via {@link derivative}.
 */
export class IntegralInterpolant {
  /** Original lower integration bound. */
  readonly lower: number;
  /** Original upper integration bound. */
  readonly upper: number;
  /** Total definite integral `∫_{lower}^{upper} f(t) dt`. */
  readonly total: number;
  /** Number of adaptive Chebyshev panels constructed. */
  readonly panels: number;

  private readonly reversed: boolean;
  private readonly lo: number;
  private readonly hi: number;
  private readonly segments: readonly ChebyshevPanel[];

  /**
   * Construct an {@link IntegralInterpolant} of `f` over `[lower, upper]`.
   *
   * @param f - Scalar integrand function
   * @param lower - Finite lower limit
   * @param upper - Finite upper limit
   * @param opts - Optional tolerance, waypoint, and panel-budget settings
   */
  constructor(
    f: (x: number) => number,
    lower: number,
    upper: number,
    opts: IntegralInterpolantOptions = {}
  ) {
    if (typeof f !== 'function') {
      throw new TypeError('integralInterpolant: integrand must be a function');
    }
    if (typeof lower !== 'number' || typeof upper !== 'number') {
      throw new TypeError('integralInterpolant: lower and upper limits must be numbers');
    }
    checkFiniteLimits(lower, upper, 'integralInterpolant');
    assertAllowedKeys('integralInterpolant', opts, INTERPOLANT_KEYS);

    const relTol = opts.relTol ?? 1e-10;
    const absTol = opts.absTol ?? 1e-12;
    const maxPanels = opts.maxPanels ?? 4096;

    if (typeof relTol !== 'number' || !Number.isFinite(relTol) || relTol < 0) {
      throw new RangeError('integralInterpolant: relTol must be a finite non-negative number');
    }
    if (typeof absTol !== 'number' || !Number.isFinite(absTol) || absTol < 0) {
      throw new RangeError('integralInterpolant: absTol must be a finite non-negative number');
    }
    if (typeof maxPanels !== 'number' || !Number.isInteger(maxPanels) || maxPanels < 1) {
      throw new RangeError('integralInterpolant: maxPanels must be a positive integer');
    }

    this.lower = lower;
    this.upper = upper;
    this.reversed = lower > upper;
    this.lo = this.reversed ? upper : lower;
    this.hi = this.reversed ? lower : upper;

    if (this.lo === this.hi) {
      this.segments = [];
      this.panels = 0;
      this.total = 0;
      return;
    }

    const bps =
      opts.waypoints !== undefined
        ? normalizeBreakpoints('integralInterpolant', opts.waypoints, this.lo, this.hi)
        : [];
    const edges = [this.lo, ...bps, this.hi];

    interface RawPanel {
      a: number;
      b: number;
      fCoeffs: Float64Array;
      antiCoeffs: Float64Array;
      panelIntegral: number;
      tailError: number;
    }

    const accepted: RawPanel[] = [];
    const stack: [number, number][] = [];
    for (let i = edges.length - 2; i >= 0; i--) {
      stack.push([edges[i], edges[i + 1]]);
    }

    let runningScale = 0;
    while (stack.length > 0) {
      const seg = stack.pop();
      if (!seg) break;
      const [a, b] = seg;
      const built = buildPanel(f, a, b);
      runningScale = Math.max(runningScale, Math.abs(built.panelIntegral));
      const tol = Math.max(absTol, relTol * Math.max(1, runningScale));
      const mid = 0.5 * (a + b);
      const canSplit = mid > a && mid < b && accepted.length + stack.length + 2 <= maxPanels;

      if ((!Number.isFinite(built.tailError) || built.tailError > tol) && canSplit) {
        stack.push([mid, b]);
        stack.push([a, mid]);
      } else {
        accepted.push({ a, b, ...built });
      }
    }

    accepted.sort((p, q) => p.a - q.a);
    let prefix = 0;
    const segments: ChebyshevPanel[] = new Array<ChebyshevPanel>(accepted.length);
    for (let i = 0; i < accepted.length; i++) {
      const p = accepted[i];
      segments[i] = {
        a: p.a,
        b: p.b,
        prefix,
        fCoeffs: p.fCoeffs,
        antiCoeffs: p.antiCoeffs,
        panelIntegral: p.panelIntegral,
      };
      prefix += p.panelIntegral;
    }

    this.segments = segments;
    this.panels = segments.length;
    this.total = this.reversed ? -prefix : prefix;
  }

  /** Locate the panel containing `x` via binary search. */
  private findPanel(x: number): ChebyshevPanel {
    const segs = this.segments;
    let lo = 0;
    let hi = segs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (x > segs[mid].b) lo = mid + 1;
      else hi = mid;
    }
    return segs[lo];
  }

  /** Evaluate `∫_{this.lo}^{x} f(t) dt` for `x ∈ [this.lo, this.hi]`. */
  private evalFromLo(x: number): number {
    if (typeof x !== 'number') {
      throw new TypeError('IntegralInterpolant.evaluate: query point x must be a number');
    }
    if (Number.isNaN(x)) return NaN;
    if (x < this.lo || x > this.hi) {
      throw new RangeError(
        `IntegralInterpolant.evaluate: query x=${x} is outside [${this.lo}, ${this.hi}]`
      );
    }
    if (this.segments.length === 0 || x === this.lo) return 0;
    const panel = this.findPanel(x);
    const t = (2 * x - (panel.a + panel.b)) / (panel.b - panel.a);
    return panel.prefix + evalChebyshev(panel.antiCoeffs, t);
  }

  /**
   * Evaluate the definite integral `F(x) = ∫_{lower}^{x} f(t) dt` at scalar `x` or array `xs`.
   *
   * @param x - Query point or array of query points inside `[min(lower, upper), max(lower, upper)]`
   * @returns Interpolated integral value(s)
   * @throws TypeError when `x` is neither a number nor an array of numbers
   * @throws RangeError when a query point lies outside `[min(lower, upper), max(lower, upper)]`
   */
  evaluate(x: number): number;
  evaluate(x: readonly number[]): number[];
  evaluate(x: number | readonly number[]): number | number[];
  evaluate(x: number | readonly number[]): number | number[] {
    if (typeof x === 'number') {
      const fromLo = this.evalFromLo(x);
      return this.reversed ? fromLo + this.total : fromLo;
    }
    if (Array.isArray(x)) {
      const out = new Array<number>(x.length);
      for (let i = 0; i < x.length; i++) {
        const fromLo = this.evalFromLo(x[i]);
        out[i] = this.reversed ? fromLo + this.total : fromLo;
      }
      return out;
    }
    throw new TypeError('IntegralInterpolant.evaluate: x must be a number or an array of numbers');
  }

  /**
   * Evaluate the definite sub-integral `∫_{a}^{b} f(t) dt` over any `[a, b]` inside the domain.
   *
   * @param a - Lower sub-interval bound
   * @param b - Upper sub-interval bound
   * @returns Interpolated value of `∫_{a}^{b} f(t) dt`
   */
  integrate(a: number, b: number): number {
    return this.evalFromLo(b) - this.evalFromLo(a);
  }

  /**
   * Evaluate the Chebyshev approximation of the integrand `f(x)` at `x`.
   *
   * @param x - Query point inside `[min(lower, upper), max(lower, upper)]`
   * @returns Approximated value of `f(x)`
   */
  derivative(x: number): number {
    if (typeof x !== 'number') {
      throw new TypeError('IntegralInterpolant.derivative: x must be a number');
    }
    if (Number.isNaN(x)) return NaN;
    if (x < this.lo || x > this.hi) {
      throw new RangeError(
        `IntegralInterpolant.derivative: query x=${x} is outside [${this.lo}, ${this.hi}]`
      );
    }
    if (this.segments.length === 0) return 0;
    const panel = this.findPanel(x);
    const t = (2 * x - (panel.a + panel.b)) / (panel.b - panel.a);
    return evalChebyshev(panel.fCoeffs, t);
  }
}

/**
 * Create a reusable definite integral interpolant for `F(x) = ∫_{lower}^{x} f(t) dt`,
 * mirroring MATLAB's `integralInterpolant(integrand, lower, upper)`.
 *
 * @param integrand - Scalar function to integrate
 * @param lower - Finite lower bound
 * @param upper - Finite upper bound
 * @param opts - Optional `{ relTol, absTol, waypoints, maxPanels }`
 * @returns An {@link IntegralInterpolant} instance supporting `evaluate(x)`, `integrate(a, b)`, and `derivative(x)`
 *
 * @example
 * const F = integralInterpolant(Math.sin, 0, Math.PI);
 * F.evaluate(Math.PI / 2)      // => ~1
 * F.integrate(0, Math.PI)      // => ~2
 */
export function integralInterpolant(
  integrand: (x: number) => number,
  lower: number,
  upper: number,
  opts?: IntegralInterpolantOptions
): IntegralInterpolant {
  return new IntegralInterpolant(integrand, lower, upper, opts);
}
