import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { buildDistribution } from '../family-core/distribution-builder.js';
import {
  invertContinuousLogTail,
  invertDiscreteIsf,
  invertDiscreteQuantile,
} from '../family-core/tail-math.js';
import { quadGK } from '../family-core/quadrature.js';
import { poissonDist } from '../poisson.js';
import { samplersFromDraw } from '../parametric-families/family-helper.js';
import { drawFromLaw, positiveArg, shapeFromCumulants } from '../extended-families/law-helpers.js';
import { densitySum, positivePart } from './density-sum.js';
import { type HalfLaw } from './half-law.js';
import { latticeSum, requireLattice } from './lattice-sum.js';

/** Largest rate for continuous jumps: the time to find the density grows with its square. */
const MAX_RATE = 1000;

const NO_JUMPS: HalfLaw = {
  atom: 1,
  density: () => 0,
  lower: () => 1,
  upper: () => 0,
  average: () => 0,
  kinks: [],
};

/** `P(U - V > x)` and `P(U - V <= x)` for `x >= 0`, and the density at `x > 0`. */
function difference(u: HalfLaw, v: HalfLaw): Pick<HalfLaw, 'density' | 'lower' | 'upper'> {
  if (v === NO_JUMPS) return u;
  const over = (f: (x: f64) => f64, x: f64): f64 =>
    v.atom * f(x) +
    v.average(
      (y) => f(x + y),
      u.kinks.filter((k) => k > x).map((k) => k - x)
    );
  return {
    density: (x) => over(u.density, x),
    lower: (x) => over(u.lower, x),
    upper: (x) => over(u.upper, x),
  };
}

/**
 * Create a compound Poisson distribution: the law of `J_1 + ... + J_N`, where `N` is Poisson with
 * the mean `lambda` and the jumps `J_i` are independent of `N` and have the law `jumpDist`.
 *
 * Wolfram: `CompoundPoissonDistribution[lambda, dist]`.
 *
 * - Integer jumps give a law on the integers (Panjer's recursion).
 * - Continuous jumps give a mixed law: 0 has the probability `exp(-lambda)`, and other values have a
 *   density. As for `censoredDist`, `pdf(0)` is the probability of 0. `mode` is 0, and `entropy` is
 *   that of the mixed law (`-P ln P` at 0 plus the integral over the density).
 *
 * Tail probabilities are accurate down to about 1e-30, and 0 below 1e-45. Integer jumps with a
 * heavy tail have the exact law up to 32,768; beyond it the tail is the leading term `lambda P(J > x)` with
 * the shift of the other jumps.
 *
 * @param lambda - Expected number of jumps > 0 (at most 1000 for continuous jumps)
 * @param jumpDist - Law of one jump, continuous without atoms, or discrete on integers
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * compoundPoissonDist(2, exponentialDist(1)).cdf(0); // 0.1353352832366127
 * ```
 */
export function compoundPoissonDist(lambda: number, jumpDist: Distribution): Distribution {
  const fn = 'compoundPoissonDist';
  _noIgnoredOptions(fn, arguments, 2);
  lambda = positiveArg(fn, 'lambda', lambda);
  if (typeof jumpDist !== 'object' || jumpDist === null || typeof jumpDist.cdf !== 'function') {
    throw new TypeError(`${fn}: jumpDist must be a Distribution`);
  }
  const [a, b] = jumpDist.support();
  const discrete = jumpDist.kind === 'discrete';
  let up = NO_JUMPS;
  let down = NO_JUMPS;
  if (discrete) {
    requireLattice(fn, jumpDist);
    const mass = jumpDist.pmf ?? jumpDist.pdf;
    if (b > 0) up = latticeSum(fn, lambda, mass, jumpDist.sf, b);
    if (a < 0) {
      down = latticeSum(
        fn,
        lambda,
        (j) => mass(-j),
        (j) => jumpDist.cdf(-j - 1),
        -a
      );
    }
  } else {
    if (lambda > MAX_RATE) {
      throw new RangeError(`${fn}: lambda must be at most ${MAX_RATE} for continuous jumps`);
    }
    if (b > 0) up = densitySum(fn, lambda, positivePart(jumpDist, false));
    if (a < 0) down = densitySum(fn, lambda, positivePart(jumpDist, true));
  }
  const plus = difference(up, down);
  const minus = difference(down, up);
  // At 0: P(up = down), which for continuous jumps is the event of no jump.
  const atZero = discrete
    ? up.atom * down.atom + (down === NO_JUMPS ? 0 : down.average(up.density, []))
    : Math.exp(-lambda);
  const step = discrete ? 1 : 0;
  const pdf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (!Number.isFinite(x) || (discrete && !Number.isInteger(x))) return 0;
    if (x === 0) return atZero;
    return x > 0 ? plus.density(x) : minus.density(-x);
  };
  const cdf = (x: f64): f64 => {
    if (!Number.isFinite(x)) return x === Infinity ? 1 : x === -Infinity ? 0 : NaN;
    if (discrete) x = Math.floor(x);
    return Math.min(1, x >= 0 ? plus.lower(x) : minus.upper(-x - step));
  };
  const sf = (x: f64): f64 => {
    if (!Number.isFinite(x)) return x === Infinity ? 0 : x === -Infinity ? 1 : NaN;
    if (discrete) x = Math.floor(x);
    return Math.min(1, x >= 0 ? plus.upper(x) : minus.lower(-x - step));
  };

  const moments = [1, 2, 3, 4].map((k) => lambda * jumpDist.moment(k));
  const mean = moments[0];
  const variance = moments[1];
  const support: [f64, f64] = [a < 0 ? -Infinity : 0, b > 0 ? Infinity : 0];
  const spread = Number.isFinite(variance) && variance > 0 ? Math.sqrt(variance) : 1;

  const quantile = (p: f64): f64 => {
    if (!(p >= 0 && p <= 1)) return NaN;
    if (p === 0) return support[0];
    if (p === 1) return support[1];
    if (discrete) return invertDiscreteQuantile(p, cdf, support[0], support[1], mean);
    const below = a < 0 ? minus.upper(0) : 0;
    if (p > below && p <= cdf(0)) return 0;
    if (p <= below) {
      return -invertContinuousLogTail(
        Math.log(p),
        (x) => Math.log(minus.upper(x)),
        true,
        [0, Infinity],
        { lo: 0, hi: spread }
      );
    }
    return p > 0.5
      ? invertContinuousLogTail(
          Math.log1p(-p),
          (x) => Math.log(plus.upper(x)),
          true,
          [0, Infinity],
          { lo: 0, hi: spread }
        )
      : invertContinuousLogTail(Math.log(p), (x) => Math.log(plus.lower(x)), false, [0, Infinity], {
          lo: 0,
          hi: spread,
        });
  };
  const isf = (q: f64): f64 => {
    if (!(q >= 0 && q <= 1)) return NaN;
    if (q === 0) return support[1];
    if (q === 1) return support[0];
    if (discrete) return invertDiscreteIsf(q, sf, support[0], support[1], mean);
    if (q >= sf(0)) return quantile(1 - q);
    return invertContinuousLogTail(
      Math.log(q),
      (x) => Math.log(plus.upper(x)),
      true,
      [0, Infinity],
      { lo: 0, hi: spread }
    );
  };

  let landmarks: number[] | undefined;
  /** `E[g(S)]` over `[lb, ub]` for the mixed law. */
  const average = (g: (x: f64) => f64, lb: f64, ub: f64, tol: f64): f64 => {
    landmarks ??= [1e-20, 1e-12, 1e-6, 1e-2, 0.25, 0.5].flatMap((p) => [quantile(p), isf(p)]);
    const cuts = [lb, ub, 0, ...up.kinks, ...down.kinks.map((k) => -k), ...landmarks];
    const points = [...new Set(cuts)].filter((x) => x >= lb && x <= ub).sort((x, y) => x - y);
    let sum = lb <= 0 && ub >= 0 ? atZero * g(0) : 0;
    const term = (x: f64): f64 => {
      const d = x === 0 ? 0 : pdf(x);
      return d === 0 ? 0 : d * g(x);
    };
    for (let i = 0; i + 1 < points.length; i++) {
      sum += quadGK(term, points[i], points[i + 1], { absTol: tol, relTol: tol });
    }
    return sum;
  };

  const mixed = discrete
    ? {}
    : {
        entropy: (): f64 => average((x) => -Math.log(pdf(x)), support[0], support[1], 1e-11),
        expect: (
          g: (x: f64) => f64 = (x) => x,
          opts: { lb?: f64; ub?: f64; conditional?: boolean; tol?: f64 } = {}
        ): f64 => {
          const lb = Math.max(support[0], opts.lb ?? support[0]);
          const ub = Math.min(support[1], opts.ub ?? support[1]);
          if (!(lb <= ub)) return opts.conditional ? NaN : 0;
          const value = average(g, lb, ub, opts.tol ?? 1e-10);
          if (!opts.conditional) return value;
          const inside = cdf(ub) - cdf(lb) + (lb === 0 ? atZero : 0);
          return inside > 0 ? value / inside : NaN;
        },
      };

  let mode = 0;
  if (discrete) {
    // The mode is between the smallest and the largest value that is not rare.
    const [from, to] = [quantile(1e-3), isf(1e-3)];
    let best = -1;
    for (let k = from; k <= to && k - from < 1e6; k++) {
      const p = pdf(k);
      if (p > best) [best, mode] = [p, k];
    }
  }
  const count = poissonDist(lambda);
  return buildDistribution({
    kind: jumpDist.kind,
    support,
    pdf,
    logpdf: (x) => Math.log(pdf(x)),
    cdf,
    sf,
    quantile,
    isf,
    mean,
    ...shapeFromCumulants(variance, moments[2], moments[3]),
    mode,
    cumulant: (order) => lambda * jumpDist.moment(order),
    ...mixed,
    ...samplersFromDraw((rng) => {
      let sum = 0;
      for (let left = drawFromLaw(count, rng); left > 0; left--) sum += drawFromLaw(jumpDist, rng);
      return sum;
    }),
  });
}
