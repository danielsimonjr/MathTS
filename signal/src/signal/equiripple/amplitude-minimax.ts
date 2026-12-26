/**
 * Minimax design of linear-phase FIR filters with linear constraints.
 *
 * The amplitude of a linear-phase filter is a linear function of its taps, so the best equiripple
 * filter solves a linear program with one constraint per frequency: `|A(f) - D(f)| w(f) <= t`. The
 * dual simplex form of it is the exchange algorithm of Remez with single exchanges; unlike the
 * Parks-McClellan program it also takes fixed taps, bands with a fixed ripple, exact values at
 * single frequencies, and several independent ripples. After each solution on a grid, the true
 * maxima of the error between the grid points are added, so the ripple is that on the continuous
 * band.
 *
 * @packageDocumentation
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { assertLoopOrder } from '../../shared/limits.js';
import { solveDenseLinear } from '../../numeric/splines-and-interpolation/helpers.js';

/** One band of a design; frequencies are fractions of the Nyquist frequency. */
export interface AmplitudeBand {
  /** First and last frequency; equal for a single point. */
  from: number;
  to: number;
  /** Desired amplitude. */
  desired: (f: number) => number;
  /** Weight of the error; with `bound` the weighted error stays within that bound. */
  weight: (f: number) => number;
  /** Index of the ripple that this band shares (default 0). */
  group?: number;
  /** Fixed limit of the weighted error; 0 forces the amplitude. */
  bound?: number;
}

/** Problem for {@link minimaxAmplitude}. */
export interface AmplitudeProblem {
  /** Filter order (number of taps minus 1). */
  order: number;
  /** Whether `h[k] = -h[order - k]`. */
  odd?: boolean;
  bands: readonly AmplitudeBand[];
  /** Given taps, by the distance from the centre `order / 2`. */
  fixed?: ReadonlyMap<number, number>;
}

/** Solution of {@link minimaxAmplitude}. */
export interface AmplitudeSolution {
  h: number[];
  /** Weighted ripple of each group. */
  ripples: number[];
}

/** One inequality `row · y >= rhs`. */
interface Inequality {
  row: Float64Array;
  rhs: number;
}

const gridDensity = 16;

/** Distances of the taps from the centre that are free, and the amplitude of the fixed ones. */
function tapBasis(problem: AmplitudeProblem): {
  distances: number[];
  value: (distance: number, f: number) => number;
  offset: (f: number) => number;
} {
  const { order, odd = false, fixed } = problem;
  const distances: number[] = [];
  for (let d = order / 2; d >= 0; d--) {
    if (!(odd && d === 0) && !fixed?.has(d)) distances.push(d);
  }
  const value = (d: number, f: number): number => {
    if (d === 0) return 1;
    return 2 * (odd ? Math.sin(Math.PI * d * f) : Math.cos(Math.PI * d * f));
  };
  const offset = (f: number): number => {
    let s = 0;
    fixed?.forEach((tap, d) => (s += tap * value(d, f)));
    return s;
  };
  return { distances, value, offset };
}

/**
 * Best filter for the bands of `problem`.
 *
 * @throws NumericError if the bounds of the bands cannot be met with this order
 */
export function minimaxAmplitude(fn: string, problem: AmplitudeProblem): AmplitudeSolution {
  const { order, odd = false, bands } = problem;
  assertLoopOrder(fn, 'order', order, 1000);
  const { distances, value, offset } = tapBasis(problem);
  const free = distances.length;
  const groups =
    1 + bands.reduce((g, b) => Math.max(g, b.bound === undefined ? (b.group ?? 0) : 0), 0);
  const size = free + groups;
  const phi = (f: number): Float64Array => Float64Array.from(distances, (d) => value(d, f));

  // Scale of the taps: the box for the start of the simplex method must hold every solution.
  let scale = 1;
  const rows: Inequality[] = [];
  const add = (band: AmplitudeBand, f: number): void => {
    const weight = band.weight(f);
    const desired = band.desired(f) - offset(f);
    scale = Math.max(scale, Math.abs(desired));
    const p = phi(f);
    for (const sign of [1, -1]) {
      const row = new Float64Array(size);
      for (let k = 0; k < free; k++) row[k] = -sign * p[k];
      if (band.bound === undefined) row[free + (band.group ?? 0)] = 1 / weight;
      rows.push({ row, rhs: -sign * desired - (band.bound ?? 0) / weight });
    }
  };
  const step = 1 / (gridDensity * (free + 1));
  for (const band of bands) {
    const count = band.to > band.from ? Math.max(2, Math.ceil((band.to - band.from) / step)) : 0;
    for (let i = 0; i <= count; i++) {
      add(band, count === 0 ? band.from : band.from + ((band.to - band.from) * i) / count);
    }
  }

  const box = 1e4 * scale;
  const unit = (k: number): Inequality => {
    const row = new Float64Array(size);
    row[k] = 1;
    return { row, rhs: k < free ? -box * (1 + k / (3 * size)) : 0 };
  };
  const simplex = new DualSimplex(
    fn,
    Array.from({ length: size }, (_, k) => unit(k)),
    Float64Array.from({ length: size }, (_, k) => (k < free ? 0 : 1))
  );

  let y = simplex.solve(rows);
  const amplitude = (f: number): number => {
    let s = offset(f);
    for (let k = 0; k < free; k++) s += y[k] * value(distances[k], f);
    return s;
  };
  const excess = (band: AmplitudeBand, f: number): number => {
    const limit = band.bound ?? y[free + (band.group ?? 0)];
    return Math.abs(amplitude(f) - band.desired(f)) * band.weight(f) - limit;
  };
  const largest = Math.max(1, ...bands.map((b) => b.weight((b.from + b.to) / 2)));
  for (let round = 0; round < 12; round++) {
    const before = rows.length;
    let worst = 0;
    for (const band of bands) {
      if (!(band.to > band.from)) continue;
      for (const f of refinedMaxima((v) => excess(band, v), band.from, band.to, step / 2)) {
        const e = excess(band, f);
        worst = Math.max(worst, e);
        if (e > 1e-13 * scale * largest) add(band, f);
      }
    }
    if (rows.length === before || worst < 1e-12 * scale * largest) break;
    y = simplex.solve(rows);
  }

  const h = new Array<number>(order + 1).fill(0);
  const set = (d: number, tap: number): void => {
    h[order / 2 - d] = odd ? -tap : tap;
    h[order / 2 + d] = tap;
  };
  problem.fixed?.forEach((tap, d) => set(d, tap));
  distances.forEach((d, k) => set(d, y[k]));
  return { h: odd ? h.map((v) => -v) : h, ripples: Array.from(y.subarray(free)) };
}

/** Interior local maxima of `g` on `[from, to]`, located to the rounding limit. */
export function refinedMaxima(
  g: (f: number) => number,
  from: number,
  to: number,
  step: number
): number[] {
  const count = Math.max(4, Math.ceil((to - from) / step));
  const at = (i: number): number => from + ((to - from) * i) / count;
  const values = Array.from({ length: count + 1 }, (_, i) => g(at(i)));
  const out: number[] = [];
  for (let i = 1; i < count; i++) {
    if (!(values[i] >= values[i - 1] && values[i] > values[i + 1])) continue;
    // Successive parabolas; an extremum is flat, so few steps reach the rounding limit of g.
    let centre = at(i);
    let width = (to - from) / count;
    for (let k = 0; k < 4; k++) {
      const [l, m, r] = [g(centre - width), g(centre), g(centre + width)];
      const curvature = l - 2 * m + r;
      if (!(curvature < 0)) break;
      const move = (0.5 * (l - r)) / curvature;
      if (!(Math.abs(move) <= 1)) break;
      centre = Math.min(to, Math.max(from, centre + move * width));
      width /= 8;
    }
    out.push(centre);
  }
  return out;
}

/**
 * Minimize `cost · y` subject to `row · y >= rhs`, by the simplex method on the dual program: the
 * basis holds the active inequalities, and the most violated one enters.
 */
class DualSimplex {
  readonly #fn: string;
  readonly #basis: Inequality[];
  readonly #cost: Float64Array;
  /** Inverse of the matrix whose rows are the active inequalities, row-major. */
  #inverse: Float64Array;

  constructor(fn: string, basis: Inequality[], cost: Float64Array) {
    this.#fn = fn;
    this.#basis = basis;
    this.#cost = cost;
    const n = basis.length;
    this.#inverse = new Float64Array(n * n);
    for (let i = 0; i < n; i++) this.#inverse[i * n + i] = 1;
  }

  solve(rows: readonly Inequality[]): Float64Array {
    const n = this.#basis.length;
    const limit = 200 * n + 2000;
    let cost = -Infinity;
    let stalled = 0;
    let best: { violation: number; y: Float64Array } = {
      violation: -Infinity,
      y: new Float64Array(n),
    };
    for (let iteration = 0; iteration < limit; iteration++) {
      if (iteration % 50 === 49) this.#refactor();
      const y = this.#point();
      let entering: Inequality | undefined;
      let violation = 0;
      let size = 1;
      for (const v of y) size = Math.max(size, Math.abs(v));
      for (const candidate of rows) {
        let s = -candidate.rhs;
        for (let k = 0; k < n; k++) s += candidate.row[k] * y[k];
        if (s < violation) {
          violation = s;
          entering = candidate;
        }
      }
      if (entering === undefined || violation > -4e-14 * size) return this.#exact();
      // The cost rises with every exchange. When it does not, only rounding errors are exchanged.
      const value = y.reduce((s, v, k) => s + v * this.#cost[k], 0);
      if (value > cost + 1e-15 * size) {
        cost = value;
        stalled = 0;
        best = { violation: -Infinity, y };
      } else {
        stalled++;
        if (violation / size > best.violation) best = { violation: violation / size, y };
        if (stalled > 4 * n && best.violation > -1e-9) return best.y;
      }
      this.#exchange(entering);
    }
    throw new NumericError(`${this.#fn}: the exchange algorithm did not converge`);
  }

  /** The point where the active inequalities are equalities. */
  #point(): Float64Array {
    const n = this.#basis.length;
    const y = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) s += this.#inverse[i * n + j] * this.#basis[j].rhs;
      y[i] = s;
    }
    return y;
  }

  #exact(): Float64Array {
    const matrix = this.#basis.map((b) => Array.from(b.row));
    return Float64Array.from(
      solveDenseLinear(
        matrix,
        this.#basis.map((b) => b.rhs),
        this.#fn
      )
    );
  }

  #exchange(entering: Inequality): void {
    const n = this.#basis.length;
    const inv = this.#inverse;
    // entering.row = sum of direction[j] times the row of the active inequality j
    const direction = new Float64Array(n);
    const multipliers = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      let d = 0;
      let l = 0;
      for (let i = 0; i < n; i++) {
        d += entering.row[i] * inv[i * n + j];
        l += this.#cost[i] * inv[i * n + j];
      }
      direction[j] = d;
      multipliers[j] = Math.max(0, l);
    }
    // Harris: of all rows that leave with a multiplier above -1e-10, take the largest pivot.
    let ratio = Infinity;
    for (let j = 0; j < n; j++) {
      if (direction[j] > 1e-9) ratio = Math.min(ratio, (multipliers[j] + 1e-10) / direction[j]);
    }
    let leaving = -1;
    for (let j = 0; j < n; j++) {
      if (!(direction[j] > 1e-9) || multipliers[j] / direction[j] > ratio) continue;
      if (leaving < 0 || direction[j] > direction[leaving]) leaving = j;
    }
    if (leaving < 0) {
      throw new NumericError(
        `${this.#fn}: no filter of this order meets the constraints, or its ripple is below the rounding error`
      );
    }
    const pivot = direction[leaving];
    for (let i = 0; i < n; i++) {
      const v = inv[i * n + leaving] / pivot;
      for (let j = 0; j < n; j++) if (j !== leaving) inv[i * n + j] -= v * direction[j];
      inv[i * n + leaving] = v;
    }
    this.#basis[leaving] = entering;
  }

  /** Compute the inverse again, which removes the rounding errors of the updates. */
  #refactor(): void {
    const n = this.#basis.length;
    const a = this.#basis.map((b) => Array.from(b.row));
    const inverse = new Float64Array(n * n);
    const order = Array.from({ length: n }, (_, i) => i);
    const e = Array.from({ length: n }, (_, i) =>
      Float64Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
    );
    for (let c = 0; c < n; c++) {
      let best = c;
      for (let r = c + 1; r < n; r++) {
        if (Math.abs(a[order[r]][c]) > Math.abs(a[order[best]][c])) best = r;
      }
      [order[c], order[best]] = [order[best], order[c]];
      const [pr, pe] = [a[order[c]], e[order[c]]];
      const p = pr[c];
      for (let j = 0; j < n; j++) {
        pr[j] /= p;
        pe[j] /= p;
      }
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const [ar, er] = [a[order[r]], e[order[r]]];
        const f = ar[c];
        if (f === 0) continue;
        for (let j = 0; j < n; j++) {
          ar[j] -= f * pr[j];
          er[j] -= f * pe[j];
        }
      }
    }
    for (let i = 0; i < n; i++) inverse.set(e[order[i]], i * n);
    this.#inverse = inverse;
  }
}
