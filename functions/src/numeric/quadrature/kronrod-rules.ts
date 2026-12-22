/**
 * Shared Gauss-Kronrod quadrature rules (G7-K15 and G10-K21), infinite-interval
 * coordinate transformations, and a binary max-heap priority queue for global adaptive
 * subdivision (`quadVec`, `cubature`, `weighted-quad`, `integral`).
 *
 * Abscissae and weights follow QUADPACK `dqk15.f` and `dqk21.f` (Piessens et al. 1983).
 *
 * @packageDocumentation
 */

/** Symmetric Gauss-Kronrod quadrature rule on `[-1, 1]`. */
export interface GaussKronrodRule {
  /** Number of Kronrod nodes (`15` or `21`). */
  readonly order: number;
  /** Full symmetric Kronrod nodes on `[-1, 1]` in ascending order. */
  readonly nodes: Float64Array;
  /** Kronrod weights matching `nodes`. */
  readonly kronrodWeights: Float64Array;
  /** Embedded Gauss weights matching `nodes` (0 at non-Gauss nodes). */
  readonly gaussWeights: Float64Array;
}

// Positive half (from 0 upward) of QUADPACK G7-K15 abscissae and weights.
const GK15_HALF_X = [
  0.0, 0.20778495500789848, 0.4058451513773972, 0.5860872354676911, 0.7415311855993945,
  0.8648644233597691, 0.9491079123427585, 0.9914553711208126,
];
const GK15_HALF_WK = [
  0.20948214108472782, 0.20443294007529889, 0.19035057806478542, 0.1690047266392679,
  0.14065325971552592, 0.10479001032225019, 0.06309209262997856, 0.022935322010529224,
];
// Gauss weights at even indices (0, 2, 4, 6) of GK15_HALF_X.
const GK15_HALF_WG = [
  0.4179591836734691, 0, 0.38183005050511876, 0, 0.2797053914892766, 0, 0.12948496616886992, 0,
];

// Positive half (from 0 upward) of QUADPACK G10-K21 abscissae and weights.
const GK21_HALF_X = [
  0.0, 0.14887433898163122, 0.2943928627014602, 0.4333953941292472, 0.5627571346686047,
  0.6794095682990244, 0.7808177265864169, 0.8650633666889845, 0.9301574913557082,
  0.9739065285171717, 0.9956571630258081,
];
const GK21_HALF_WK = [
  0.1494455540029169, 0.14773910490133849, 0.14277593857706009, 0.13470921731147334,
  0.12349197626206584, 0.10938715880229764, 0.0931254545836976, 0.07503967481091996,
  0.054755896574351995, 0.032558162307964725, 0.011694638867371874,
];
// Gauss weights at odd indices (1, 3, 5, 7, 9) of GK21_HALF_X.
const GK21_HALF_WG = [
  0, 0.2955242247147533, 0, 0.26926671930999674, 0, 0.21908636251598224, 0, 0.14945134915058053, 0,
  0.06667134430868714, 0,
];

function buildSymmetricRule(
  halfX: readonly number[],
  halfWk: readonly number[],
  halfWg: readonly number[]
): GaussKronrodRule {
  const m = halfX.length - 1;
  const order = 2 * m + 1;
  const nodes = new Float64Array(order);
  const kronrodWeights = new Float64Array(order);
  const gaussWeights = new Float64Array(order);
  for (let i = 0; i < m; i++) {
    const src = m - i;
    nodes[i] = -halfX[src];
    kronrodWeights[i] = halfWk[src];
    gaussWeights[i] = halfWg[src];
    nodes[order - 1 - i] = halfX[src];
    kronrodWeights[order - 1 - i] = halfWk[src];
    gaussWeights[order - 1 - i] = halfWg[src];
  }
  nodes[m] = 0;
  kronrodWeights[m] = halfWk[0];
  gaussWeights[m] = halfWg[0];
  return { order, nodes, kronrodWeights, gaussWeights };
}

/** Standard 15-point Gauss-Kronrod rule (G7-K15) on `[-1, 1]`. */
export const GK15_RULE: GaussKronrodRule = buildSymmetricRule(
  GK15_HALF_X,
  GK15_HALF_WK,
  GK15_HALF_WG
);

/** Standard 21-point Gauss-Kronrod rule (G10-K21) on `[-1, 1]`. */
export const GK21_RULE: GaussKronrodRule = buildSymmetricRule(
  GK21_HALF_X,
  GK21_HALF_WK,
  GK21_HALF_WG
);

/** Coordinate transformation mapping a finite or infinite 1-D interval onto a finite domain. */
export interface IntervalTransform1D {
  /** Transformed finite lower bound. */
  readonly uMin: number;
  /** Transformed finite upper bound. */
  readonly uMax: number;
  /** Orientation sign (`+1` or `-1` when bounds were reversed). */
  readonly sign: number;
  /** True when either original endpoint was `±Infinity`. */
  readonly isInfinite: boolean;
  /** Map transformed coordinate `u` to original `x`. */
  readonly toX: (u: number) => number;
  /** Jacobian `|dx/du|` (including orientation sign). */
  readonly jacobian: (u: number) => number;
  /** Inverse map from a finite original breakpoint `x` to `u` (strictly inside `(uMin, uMax)`). */
  readonly toU: (x: number) => number;
}

/**
 * Construct a smooth change of variable mapping `[a, b]` (finite, semi-infinite, or doubly
 * infinite) onto a finite interval `[uMin, uMax]`.
 *
 * @param fnName - Public function name used in error messages
 * @param a - Lower integration limit (finite or `±Infinity`)
 * @param b - Upper integration limit (finite or `±Infinity`)
 * @returns An {@link IntervalTransform1D} object
 * @throws TypeError when `a` or `b` is not a number
 * @throws RangeError when `a` or `b` is NaN or both are equal infinities
 */
export function makeIntervalTransform(fnName: string, a: number, b: number): IntervalTransform1D {
  if (typeof a !== 'number' || typeof b !== 'number') {
    throw new TypeError(`${fnName}: integration limits must be numbers`);
  }
  if (Number.isNaN(a) || Number.isNaN(b)) {
    throw new RangeError(`${fnName}: a limit is NaN`);
  }
  if (Number.isFinite(a) && Number.isFinite(b)) {
    if (a <= b) {
      return {
        uMin: a,
        uMax: b,
        sign: 1,
        isInfinite: false,
        toX: (u) => u,
        jacobian: () => 1,
        toU: (x) => x,
      };
    }
    return {
      uMin: b,
      uMax: a,
      sign: -1,
      isInfinite: false,
      toX: (u) => u,
      jacobian: () => -1,
      toU: (x) => x,
    };
  }
  if (a === b) {
    throw new RangeError(`${fnName}: infinite limits are not supported when equal`);
  }
  const reversed = a > b;
  const lo = reversed ? b : a;
  const hi = reversed ? a : b;
  const sign = reversed ? -1 : 1;

  if (lo === -Infinity && hi === Infinity) {
    // x = t / (1 - t^2), t in (-1, 1), dx/dt = (1 + t^2) / (1 - t^2)^2
    return {
      uMin: -1,
      uMax: 1,
      sign,
      isInfinite: true,
      toX: (t) => t / (1 - t * t),
      jacobian: (t) => {
        const d = 1 - t * t;
        return (sign * (1 + t * t)) / (d * d);
      },
      toU: (x) => {
        if (x === 0) return 0;
        // Solve x t^2 + t - x = 0 for the root in (-1, 1): t = 2x / (1 + sqrt(1 + 4x^2))
        return (2 * x) / (1 + Math.sqrt(1 + 4 * x * x));
      },
    };
  }

  if (hi === Infinity) {
    // [lo, Infinity): x = lo + t / (1 - t), t in [0, 1), dx/dt = 1 / (1 - t)^2
    return {
      uMin: 0,
      uMax: 1,
      sign,
      isInfinite: true,
      toX: (t) => lo + t / (1 - t),
      jacobian: (t) => {
        const d = 1 - t;
        return sign / (d * d);
      },
      toU: (x) => {
        const d = x - lo;
        return d / (1 + d);
      },
    };
  }

  // (-Infinity, hi]: x = hi - (1 - t) / t, t in (0, 1], dx/dt = 1 / t^2
  return {
    uMin: 0,
    uMax: 1,
    sign,
    isInfinite: true,
    toX: (t) => hi - (1 - t) / t,
    jacobian: (t) => sign / (t * t),
    toU: (x) => 1 / (1 + (hi - x)),
  };
}

/**
 * Evaluate a scalar Gauss-Kronrod rule on `[a, b]`.
 *
 * @param rule - Gauss-Kronrod rule (`GK15_RULE` or `GK21_RULE`)
 * @param f - Scalar integrand
 * @param a - Lower panel endpoint
 * @param b - Upper panel endpoint
 * @returns `{ value, error, neval }`
 */
export function evalScalarGK(
  rule: GaussKronrodRule,
  f: (x: number) => number,
  a: number,
  b: number
): { value: number; error: number; neval: number } {
  const half = 0.5 * (b - a);
  const mid = 0.5 * (a + b);
  let k = 0;
  let g = 0;
  const { order, nodes, kronrodWeights, gaussWeights } = rule;
  for (let i = 0; i < order; i++) {
    const fx = f(mid + half * nodes[i]);
    k += kronrodWeights[i] * fx;
    if (gaussWeights[i] !== 0) {
      g += gaussWeights[i] * fx;
    }
  }
  const value = half * k;
  const error = Math.abs(value - half * g);
  return { value, error, neval: order };
}

/** Compute Euclidean (`'2'`) or infinity (`'max'`) norm of a numeric buffer. */
export function errorNorm(values: ArrayLike<number>, norm: '2' | 'max'): number {
  if (norm === 'max') {
    let m = 0;
    for (let i = 0; i < values.length; i++) {
      const a = Math.abs(values[i]);
      if (Number.isNaN(a)) return NaN;
      if (a > m) m = a;
    }
    return m;
  }
  let sumSq = 0;
  let maxAbs = 0;
  for (let i = 0; i < values.length; i++) {
    const a = Math.abs(values[i]);
    if (Number.isNaN(a)) return NaN;
    if (a > maxAbs) maxAbs = a;
  }
  if (maxAbs === 0) return 0;
  if (!Number.isFinite(maxAbs)) return Infinity;
  for (let i = 0; i < values.length; i++) {
    const s = values[i] / maxAbs;
    sumSq += s * s;
  }
  return maxAbs * Math.sqrt(sumSq);
}

/** Item stored inside {@link MaxHeap}, ordered by descending `priority`. */
export interface PrioritizedItem {
  /** Priority value (largest item is popped first). */
  priority: number;
}

/** Binary max-heap priority queue for global adaptive panel subdivision. */
export class MaxHeap<T extends PrioritizedItem> {
  private readonly items: T[] = [];

  /** Number of items currently in the heap. */
  get size(): number {
    return this.items.length;
  }

  /** Insert an item into the heap in O(log n). */
  push(item: T): void {
    this.items.push(item);
    let idx = this.items.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (this.items[parent].priority >= this.items[idx].priority) break;
      const tmp = this.items[parent];
      this.items[parent] = this.items[idx];
      this.items[idx] = tmp;
      idx = parent;
    }
  }

  /** Remove and return the highest-priority item in O(log n), or `undefined` when empty. */
  pop(): T | undefined {
    const n = this.items.length;
    if (n === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop();
    if (n > 1 && last !== undefined) {
      this.items[0] = last;
      let idx = 0;
      const len = this.items.length;
      while (true) {
        const left = 2 * idx + 1;
        const right = left + 1;
        let largest = idx;
        if (left < len && this.items[left].priority > this.items[largest].priority) {
          largest = left;
        }
        if (right < len && this.items[right].priority > this.items[largest].priority) {
          largest = right;
        }
        if (largest === idx) break;
        const tmp = this.items[idx];
        this.items[idx] = this.items[largest];
        this.items[largest] = tmp;
        idx = largest;
      }
    }
    return top;
  }

  /** Return all remaining items in heap array order. */
  toArray(): readonly T[] {
    return this.items;
  }
}

/**
 * Validate and sort interior breakpoints strictly inside `(min(a, b), max(a, b))`.
 *
 * @param fnName - Public function name used in error messages
 * @param points - Caller-supplied breakpoints
 * @param lo - Lower bound `min(a, b)`
 * @param hi - Upper bound `max(a, b)`
 * @returns Deduplicated sorted finite breakpoints strictly inside `(lo, hi)`
 * @throws TypeError when `points` is not an array of numbers
 * @throws RangeError when any breakpoint is NaN or infinite
 */
export function normalizeBreakpoints(
  fnName: string,
  points: unknown,
  lo: number,
  hi: number
): number[] {
  if (!Array.isArray(points)) {
    throw new TypeError(`${fnName}: points/waypoints must be an array of numbers`);
  }
  const kept: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const p: unknown = points[i];
    if (typeof p !== 'number') {
      throw new TypeError(`${fnName}: points/waypoints entries must be numbers`);
    }
    if (!Number.isFinite(p)) {
      throw new RangeError(`${fnName}: points/waypoints entries must be finite numbers`);
    }
    if (p > lo && p < hi) {
      kept.push(p);
    }
  }
  kept.sort((x, y) => x - y);
  const unique: number[] = [];
  for (let i = 0; i < kept.length; i++) {
    if (i === 0 || kept[i] !== kept[i - 1]) {
      unique.push(kept[i]);
    }
  }
  return unique;
}
