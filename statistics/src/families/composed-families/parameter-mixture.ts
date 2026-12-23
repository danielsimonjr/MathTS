import { type Distribution, type f64 } from '../types.js';
import { mixtureDist } from '../derived/composites.js';
import { rvContinuous } from '../derived/rv-continuous.js';
import { quadGK } from '../family-core/quadrature.js';
import { assertOptions } from '../parametric-families/data-families.js';
import { openUniform } from '../parametric-families/family-helper.js';
import { isDistribution } from '../../named-distributions/is-distribution.js';
import { latticeRange, tabulateLattice, withDraw } from './law-assembly.js';

/** Options of {@link parameterMixtureDist}. */
export interface ParameterMixtureOptions {
  /** Support of the mixture (default: the union of the supports over the range of the weight law). */
  support?: readonly [number, number];
}

/** Levels of the weight law that bound the panels of an integral over the parameter. */
const LEVELS = [1e-12, 1e-6, 0.01, 0.25, 0.75, 0.99, 1 - 1e-6];
/** Largest number of values of a discrete parameter. */
const MAX_COMPONENTS = 20_000;

/** Combine the moments of the components, each given with its weight law expectation. */
function mixedMoments(
  expect: (g: (d: Distribution) => f64) => f64
): Pick<Distribution, 'mean' | 'variance' | 'skewness' | 'kurtosis'> {
  const mean = expect((d) => d.mean);
  if (!Number.isFinite(mean)) return { mean, variance: NaN, skewness: NaN, kurtosis: NaN };
  const variance = expect((d) => d.variance + (d.mean - mean) ** 2);
  if (!(variance > 0) || variance === Infinity) {
    return { mean, variance, skewness: NaN, kurtosis: NaN };
  }
  const third = (d: Distribution): f64 => d.skewness * d.std ** 3;
  const m3 = expect((d) => {
    const e = d.mean - mean;
    return third(d) + 3 * e * d.variance + e ** 3;
  });
  const m4 = expect((d) => {
    const e = d.mean - mean;
    return (d.kurtosis + 3) * d.variance ** 2 + 4 * e * third(d) + 6 * e * e * d.variance + e ** 4;
  });
  return { mean, variance, skewness: m3 / variance ** 1.5, kurtosis: m4 / variance ** 2 - 3 };
}

/**
 * Distribution of `X` when `X` given a parameter `t` has the law `family(t)`, and `t` is random
 * with the law `weight`. Wolfram: `ParameterMixtureDistribution[dist[t], t \[Distributed] weight]`.
 *
 * A discrete weight gives a finite mixture (its tails are cut at 1e-17). For a continuous weight
 * every function is an adaptive integral over `t`, so a quantile takes some milliseconds. For two
 * random parameters use the result of one mixture as the family of the next.
 *
 * @param family - Law of `X` for a value of the parameter
 * @param weight - Law of the parameter
 * @param options - `support` of the mixture, when the one that is found is not right
 * @returns A {@link Distribution}
 *
 * @example
 * ```ts
 * // A Poisson law with a gamma rate is negative binomial.
 * parameterMixtureDist((r) => poissonDist(r), gammaDist(3, 1)).pmf(2); // 0.1875
 * ```
 */
export function parameterMixtureDist(
  family: (parameter: number) => Distribution,
  weight: Distribution,
  options: ParameterMixtureOptions = {}
): Distribution {
  const fn = 'parameterMixtureDist';
  assertOptions(fn, options, ['support']);
  if (typeof family !== 'function') throw new TypeError(`${fn}: family must be a function`);
  if (!isDistribution(weight)) throw new TypeError(`${fn}: weight must be a distribution`);
  const cache = new Map<number, Distribution>();
  const at = (t: f64): Distribution => {
    let d = cache.get(t);
    if (d === undefined) {
      d = family(t);
      if (!isDistribution(d)) throw new TypeError(`${fn}: family must return a distribution`);
      if (cache.size > 50_000) cache.clear();
      cache.set(t, d);
    }
    return d;
  };
  const { kind } = at(weight.median());
  const draw = (rng: () => number): f64 => {
    const d = at(weight.sampleWith?.(rng) ?? weight.quantile(openUniform(rng)));
    return d.sampleWith?.(rng) ?? d.quantile(openUniform(rng));
  };

  let expect: (g: (d: Distribution) => f64) => f64;
  let probes: number[];
  if (weight.kind === 'discrete') {
    const [lo, hi] = latticeRange(weight);
    if (hi - lo > MAX_COMPONENTS) {
      throw new RangeError(`${fn}: the weight law has more than ${MAX_COMPONENTS} values`);
    }
    const values: number[] = [];
    // A weight law on other points than the integers steps from one quantile to the next.
    for (let t = lo; t <= hi;) {
      if (weight.pmf(t) > 0) values.push(t);
      const next = weight.quantile(Math.min(1, weight.cdf(t) + 1e-15));
      t = next > t ? next : t + 1;
    }
    const probs = values.map((t) => weight.pmf(t));
    const total = probs.reduce((s, v) => s + v, 0);
    if (kind === 'continuous') return mixtureDist(values.map(at), probs);
    expect = (g) => values.reduce((s, t, i) => s + (probs[i] / total) * g(at(t)), 0);
    probes = values;
  } else {
    const [a, b] = weight.support();
    const cuts = [a, ...LEVELS.map((p) => weight.quantile(p)), weight.isf(1e-12), b];
    const panels = cuts.flatMap((lo, i): [f64, f64][] =>
      i + 1 < cuts.length && cuts[i + 1] > lo ? [[lo, cuts[i + 1]]] : []
    );
    const settings = { absTol: 1e-16, relTol: 1e-12, maxSubdivisions: 60 };
    expect = (g) =>
      panels.reduce(
        (s, [lo, hi]) =>
          s +
          quadGK(
            (t) => {
              const f = weight.pdf(t);
              return f > 0 ? f * g(at(t)) : 0;
            },
            lo,
            hi,
            settings
          ),
        0
      );
    probes = [weight.quantile(1e-12), weight.median(), weight.isf(1e-12)];
  }

  if (kind === 'discrete') {
    // The table covers the component laws up to 1e-17 at the extreme parameters.
    const ranges = probes.map((t) => latticeRange(at(t)));
    const range: [number, number] = [
      options.support?.[0] ?? Math.min(...ranges.map((r) => r[0])),
      Math.min(options.support?.[1] ?? Infinity, Math.max(...ranges.map((r) => r[1]))),
    ];
    return withDraw(
      tabulateLattice(fn, range, (k) => expect((d) => d.pmf(k))),
      draw
    );
  }
  const supports = probes.map((t) => at(t).support());
  const end = (side: 0 | 1): f64 => {
    const given = options.support?.[side];
    if (given !== undefined) return given;
    const values = supports.map((s) => s[side]);
    const extreme = side === 0 ? Math.min(...values) : Math.max(...values);
    // An end that moves with an unbounded parameter has no limit.
    const moves = values.some((v) => v !== values[0]);
    const unbounded = weight.support().some((v) => !Number.isFinite(v));
    if (!moves) return extreme;
    if (unbounded && extreme !== values[1]) return side === 0 ? -Infinity : Infinity;
    return side === 0
      ? Math.min(...weight.support().map((t) => endAt(at, t, side, extreme)))
      : Math.max(...weight.support().map((t) => endAt(at, t, side, extreme)));
  };
  const support: [f64, f64] = [end(0), end(1)];
  return withDraw(
    rvContinuous({
      pdf: (x) => expect((d) => d.pdf(x)),
      cdf: (x) => expect((d) => d.cdf(x)),
      sf: (x) => expect((d) => d.sf(x)),
      support,
      ...mixedMoments(expect),
    }),
    draw
  );
}

/** One end of the support of a component, or `other` where the family does not exist. */
function endAt(at: (t: f64) => Distribution, t: f64, side: 0 | 1, other: f64): f64 {
  try {
    return at(t).support()[side];
  } catch {
    return other;
  }
}
