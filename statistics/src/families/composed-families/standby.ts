import { type Distribution, type f64 } from '../types.js';
import { rvContinuous } from '../derived/rv-continuous.js';
import { quadGK } from '../family-core/quadrature.js';
import { assertOptions } from '../parametric-families/data-families.js';
import { openUniform } from '../parametric-families/family-helper.js';
import { isDistribution } from '../../named-distributions/is-distribution.js';
import { withDraw } from './law-assembly.js';
import { tabulateDensity, type DensityTable } from './density-table.js';

/** Options of {@link standbyDist}. */
export interface StandbyOptions {
  /**
   * How the switch to the next component works: a probability in `[0, 1]` that it works each time
   * (default 1), or the lifetime law of the switch, which must then work at the moment of failure.
   */
  switch?: number | Distribution;
}

/** Levels that bound the panels of a convolution integral. */
const LEVELS = [1e-9, 1e-3, 0.1, 0.5, 0.9, 0.999];
const UPPER_LEVELS = [1e-6, 1e-9, 1e-13];

/** Points of a law that show where its mass is. */
const landmarks = (d: Distribution): f64[] => [
  ...LEVELS.map((p) => d.quantile(p)),
  ...UPPER_LEVELS.map((q) => d.isf(q)),
];

/** Mean and central moments 2 to 4. */
type Moments = readonly [f64, f64, f64, f64];

/** Moments of the sum of independent variables, given with the moments of the law `d`. */
function addMoments([m, v, c3, c4]: Moments, d: Distribution): Moments {
  const w = d.variance;
  return [
    m + d.mean,
    v + w,
    c3 + d.skewness * d.std ** 3,
    c4 + (d.kurtosis + 3) * w * w + 6 * v * w,
  ];
}

/** Moments of a mixture. */
function mixMoments(parts: readonly { weight: f64; moments: Moments }[]): Moments {
  const used = parts.filter((p) => p.weight > 0);
  const sum = (f: (m: Moments) => f64): f64 =>
    used.reduce((s, p) => s + p.weight * f(p.moments), 0);
  const mean = sum((m) => m[0]);
  return [
    mean,
    sum(([m, v]) => v + (m - mean) ** 2),
    sum(([m, v, c]) => c + 3 * (m - mean) * v + (m - mean) ** 3),
    sum(([m, v, c, k]) => {
      const e = m - mean;
      return k + 4 * e * c + 6 * e * e * v + e ** 4;
    }),
  ];
}

/** A term of the lifetime density with its tails. */
interface Stage {
  weight: f64;
  pdf: (x: f64) => f64;
  cdf: (x: f64) => f64;
  sf: (x: f64) => f64;
}

/**
 * Lifetime of a cold standby system: a component runs until it fails, then the next one starts.
 * Wolfram: `StandbyDistribution[dist1, {dist2, ..., distn}]`, with the probability `p` of a switch
 * that works, or the lifetime law of the switch, as the third argument.
 *
 * The densities of the sums are convolution integrals that are tabulated once, with a relative
 * accuracy of about 1e-10 (1e-17 of the mass of each tail is outside the table).
 *
 * @param first - Lifetime law of the first component: continuous, on non-negative numbers
 * @param spares - Lifetime laws of the standby components, in order
 * @param options - `switch`
 * @returns A {@link Distribution}
 *
 * @example
 * ```ts
 * // Two exponential components: a gamma lifetime.
 * standbyDist(exponentialDist(1), [exponentialDist(1)]).mean; // 2
 * ```
 */
export function standbyDist(
  first: Distribution,
  spares: readonly Distribution[],
  options: StandbyOptions = {}
): Distribution {
  const fn = 'standbyDist';
  assertOptions(fn, options, ['switch']);
  if (!Array.isArray(spares) || spares.length === 0) {
    throw new TypeError(`${fn}: spares must be an array of at least one distribution`);
  }
  const laws = [first, ...spares];
  const readLife = (d: unknown): Distribution => {
    if (!isDistribution(d)) throw new TypeError(`${fn}: every component must be a distribution`);
    if (d.kind !== 'continuous' || !(d.support()[0] >= 0)) {
      throw new RangeError(`${fn}: a lifetime law must be continuous, on non-negative numbers`);
    }
    return d;
  };
  laws.forEach(readLife);
  const given = options.switch ?? 1;
  if (typeof given === 'number' && !(given >= 0 && given <= 1)) {
    throw new RangeError(`${fn}: the switch probability must be in [0, 1]`);
  }
  const p = typeof given === 'number' ? given : 1;
  const life = typeof given === 'number' ? undefined : readLife(given);
  const works = (t: f64): f64 => life?.sf(t) ?? 1;
  const n = laws.length;

  // g_j: density of the time when component j fails and all switches before have worked.
  const stages: Stage[] = [];
  let g: (x: f64) => f64 = first.pdf;
  let low = first.support()[0];
  let high = first.isf(1e-17);
  let marks = landmarks(first);
  let reached = 1;
  const start = low;
  for (let j = 0; j < n; j++) {
    const last = j === n - 1;
    let table: DensityTable | undefined;
    if (j > 0) {
      const next = laws[j];
      const [nextLow, nextHigh] = next.support();
      const steps = landmarks(next);
      const before = g;
      const [from, to, own] = [low, high, marks];
      const convolve = (x: f64): f64 => {
        const a = Math.max(from, x - nextHigh);
        const b = Math.min(to, x - nextLow);
        if (!(b > a)) return 0;
        const cuts = [...own, ...steps.map((s) => x - s), (a + b) / 2]
          .filter((t) => t > a && t < b)
          .sort((s, t) => s - t);
        let total = 0;
        let left = a;
        for (const right of [...cuts, b]) {
          if (right > left) {
            total += quadGK((t) => before(t) * works(t) * next.pdf(x - t), left, right, {
              absTol: 0,
              relTol: 1e-12,
              maxSubdivisions: 40,
            });
          }
          left = right;
        }
        return total;
      };
      low += nextLow;
      high += next.isf(1e-17);
      table = tabulateDensity(convolve, low, high);
      g = table.pdf;
      marks = [0.001, 0.1, 0.5, 0.9, 0.999].map(table.quantile);
    }
    const share = last ? 1 : 1 - p;
    if (life && !last) {
      const failing = g;
      const own = tabulateDensity((x) => failing(x) * life.cdf(x), low, high);
      stages.push({ weight: 1, pdf: (x) => failing(x) * life.cdf(x), cdf: own.cdf, sf: own.sf });
    } else if (share * reached > 0) {
      stages.push({
        weight: share * reached,
        pdf: g,
        cdf: table?.cdf ?? first.cdf,
        sf: table?.sf ?? first.sf,
      });
    }
    reached *= p;
    if (reached === 0) break;
  }

  const combine =
    (key: 'pdf' | 'cdf' | 'sf') =>
    (x: f64): f64 =>
      stages.reduce((s, part) => s + part.weight * part[key](x), 0);
  let moments: Moments | undefined;
  if (!life) {
    let sum: Moments = [0, 0, 0, 0];
    const parts = laws.map((d, j) => {
      sum = addMoments(sum, d);
      return { weight: j === n - 1 ? p ** j : p ** j * (1 - p), moments: sum };
    });
    moments = mixMoments(parts);
  }
  const law = rvContinuous({
    pdf: combine('pdf'),
    cdf: combine('cdf'),
    sf: combine('sf'),
    support: [start, laws.reduce((s, d) => s + d.support()[1], 0)],
    ...(moments && {
      mean: moments[0],
      variance: moments[1],
      skewness: moments[2] / moments[1] ** 1.5,
      kurtosis: moments[3] / moments[1] ** 2 - 3,
    }),
  });
  const one = (d: Distribution, rng: () => number): f64 =>
    d.sampleWith?.(rng) ?? d.quantile(openUniform(rng));
  return withDraw(law, (rng) => {
    const limit = life ? one(life, rng) : Infinity;
    let t = one(first, rng);
    for (const d of spares) {
      if (t > limit || (p < 1 && rng() >= p)) break;
      t += one(d, rng);
    }
    return t;
  });
}
