import {
  buildStructureEvaluator,
  type CoherentSystemSpec,
} from '../distribution-functions/descriptive-p2-distributions.js';
import { quadGK } from '../families/family-core/quadrature.js';
import { log1mexp, logSumExpArray } from '../families/family-core/tail-math.js';
import { tailedFamily } from '../families/shape-families/family-shell.js';
import { type Distribution, type f64 } from '../families/types.js';
import { isDistribution } from '../named-distributions/is-distribution.js';

/** Probabilities of a system whose components have failed with the probabilities `F`. */
interface SystemLaw {
  /** Log of the probability that the system works at `t`. */
  logsf: (t: f64) => f64;
  /** Log of the probability that it has failed. */
  logcdf: (t: f64) => f64;
  /** Log density of the failure time. */
  logpdf: (t: f64) => f64;
  /** Failure time from the failure times of the components. */
  lifetime: (times: Float64Array) => f64;
}

const sum = (v: readonly f64[]): f64 => v.reduce((a, b) => a + b, 0);

/** All components work (`series`), or one works (`parallel`). */
function oneTailLaw(parts: readonly Distribution[], series: boolean): SystemLaw {
  const tail = (t: f64): f64[] => parts.map((d) => (series ? d.logsf(t) : d.logcdf(t)));
  const own = (t: f64): f64 => sum(tail(t));
  const other = (t: f64): f64 => log1mexp(-own(t));
  return {
    logsf: series ? own : other,
    logcdf: series ? other : own,
    logpdf: (t) => {
      const logs = tail(t);
      return logSumExpArray(parts.map((d, i) => d.logpdf(t) + sum(logs.filter((_, j) => j !== i))));
    },
    lifetime: (times) => (series ? Math.min(...times) : Math.max(...times)),
  };
}

/** Probabilities that exactly `0, 1, ...` of the components work. */
function workingCounts(R: readonly f64[], F: readonly f64[]): Float64Array {
  const p = new Float64Array(R.length + 1);
  p[0] = 1;
  for (let i = 0; i < R.length; i++) {
    for (let j = i + 1; j >= 1; j--) p[j] = p[j] * F[i] + p[j - 1] * R[i];
    p[0] *= F[i];
  }
  return p;
}

/** At least `k` components work. */
function kOfNLaw(parts: readonly Distribution[], k: number): SystemLaw {
  const n = parts.length;
  const counts = (t: f64, skip = -1): Float64Array => {
    const used = parts.filter((_, i) => i !== skip);
    return workingCounts(
      used.map((d) => d.sf(t)),
      used.map((d) => d.cdf(t))
    );
  };
  return {
    logsf: (t) => Math.log(sum(Array.from(counts(t).subarray(k)))),
    logcdf: (t) => Math.log(sum(Array.from(counts(t).subarray(0, k)))),
    logpdf: (t) => Math.log(sum(parts.map((d, i) => d.pdf(t) * counts(t, i)[k - 1]))),
    lifetime: (times) => times.slice().sort()[n - k],
  };
}

/** Largest number of components of a general structure. */
const MAX_COMPONENTS = 16;

/** A general structure, from the table of its state function. */
function structureLaw(
  fn: string,
  parts: readonly Distribution[],
  system: CoherentSystemSpec
): SystemLaw {
  const n = parts.length;
  if (n > MAX_COMPONENTS) {
    throw new RangeError(`${fn}: a general structure has at most ${MAX_COMPONENTS} components`);
  }
  const evaluate = buildStructureEvaluator(fn, system, n);
  const size = 1 << n;
  const works = new Uint8Array(size);
  for (let mask = 0; mask < size; mask++) {
    works[mask] = Number(evaluate(parts.map((_, i) => (mask >> i) & 1)));
  }
  let coherent = works[0] === 0 && works[size - 1] === 1;
  for (let mask = 0; mask < size; mask++) {
    for (let i = 0; i < n; i++) coherent &&= works[mask] <= works[mask | (1 << i)];
  }
  if (!coherent) {
    throw new RangeError(
      `${fn}: the structure must fail with all components, and a repair must never make it fail`
    );
  }
  /** Sum of the state probabilities over the components except `skip`. */
  const total = (t: f64, wanted: (mask: number) => boolean, skip = -1): f64 => {
    const R = parts.map((d) => d.sf(t));
    const F = parts.map((d) => d.cdf(t));
    let acc = 0;
    for (let mask = 0; mask < size; mask++) {
      if ((skip >= 0 && (mask >> skip) & 1) || !wanted(mask)) continue;
      let p = 1;
      for (let i = 0; i < n && p > 0; i++) {
        if (i !== skip) p *= (mask >> i) & 1 ? R[i] : F[i];
      }
      acc += p;
    }
    return acc;
  };
  return {
    logsf: (t) => Math.log(total(t, (mask) => works[mask] === 1)),
    logcdf: (t) => Math.log(total(t, (mask) => works[mask] === 0)),
    // Component i is critical when its state decides the state of the system.
    logpdf: (t) =>
      Math.log(
        sum(
          parts.map(
            (d, i) =>
              d.pdf(t) * total(t, (mask) => works[mask] === 0 && works[mask | (1 << i)] === 1, i)
          )
        )
      ),
    lifetime: (times) => {
      const order = Array.from(times.keys()).sort((i, j) => times[i] - times[j]);
      let mask = size - 1;
      for (const i of order) {
        mask &= ~(1 << i);
        if (works[mask] === 0) return times[i];
      }
      return Infinity;
    },
  };
}

/**
 * Create the distribution of the time to failure of a system with independent components (Wolfram
 * `ReliabilityDistribution`).
 *
 * The system is `'series'`, `'parallel'`, `{ kind: 'kOfN', k }`, `{ kind: 'minCutSets', n, cutSets }`
 * or `{ kind: 'structure', n, evaluate }`, as for the importance measures (for example
 * `StructuralImportance`). `evaluate` gets the states of the components (1: works); it takes the
 * place of the Boolean expression of Wolfram. A general structure has at most 16 components.
 *
 * @param system - Coherent system of the components
 * @param components - Distributions of the lifetimes: continuous, on non-negative numbers
 * @returns A {@link Distribution} object. The moments come from quadrature of the survival
 *   function.
 *
 * @example
 * ```ts
 * const parts = [exponentialDist(1), exponentialDist(2)];
 * reliabilityDist('series', parts).mean; // 0.3333333333333333
 * reliabilityDist('parallel', parts).mean; // 1.1666666666666667
 * ```
 */
export function reliabilityDist(
  system: CoherentSystemSpec,
  components: readonly Distribution[]
): Distribution {
  const fn = 'reliabilityDist';
  if (!Array.isArray(components) || !components.every(isDistribution)) {
    throw new TypeError(`${fn}: components must be an array of distribution objects`);
  }
  const n = components.length;
  if (n === 0) throw new RangeError(`${fn}: at least one component is needed`);
  for (const d of components) {
    if (d.kind !== 'continuous' || !(d.support()[0] >= 0)) {
      throw new RangeError(`${fn}: a lifetime must be continuous and not negative`);
    }
  }
  const kind = typeof system === 'string' ? system : system?.kind;
  if (typeof system === 'object' && system !== null && 'n' in system) {
    if (system.n !== undefined && system.n !== n) {
      throw new RangeError(`${fn}: the system has ${system.n} components, but ${n} were given`);
    }
  }
  let law: SystemLaw;
  if (kind === 'series' || kind === 'parallel') {
    law = oneTailLaw(components, kind === 'series');
  } else if (typeof system === 'object' && system?.kind === 'kOfN') {
    const { k } = system;
    if (!Number.isInteger(k) || k < 1 || k > n) {
      throw new RangeError(`${fn}: k must be an integer from 1 to ${n}`);
    }
    law = kOfNLaw(components, k);
  } else {
    law = structureLaw(fn, components, system);
  }

  const lowEnds = Float64Array.from(components, (d) => d.support()[0]);
  const highEnds = Float64Array.from(components, (d) => d.support()[1]);
  const [a, b] = [law.lifetime(lowEnds), law.lifetime(highEnds)];
  // A time between the ends where the system has failed with a moderate probability.
  const middle = law.lifetime(Float64Array.from(components, (d) => d.median()));
  const shell = (mean: f64, moments: [f64, f64, f64], mode: f64): Distribution =>
    tailedFamily({
      support: [a, b],
      logpdf: law.logpdf,
      logpdfAtEnd: law.logpdf,
      logcdf: law.logcdf,
      logsf: law.logsf,
      solverStart: [middle, middle - a || 1],
      mean,
      variance: moments[0],
      skewness: moments[1],
      kurtosis: moments[2],
      mode,
      draw: (rng) => law.lifetime(Float64Array.from(components, (d) => d.quantile(rng()))),
    });
  const plain = shell(NaN, [NaN, NaN, NaN], NaN);

  // Tail index -d ln S / d ln t: the moment of order j exists when the index is larger than j.
  const [x1, x2] = [plain.isf(1e-30), plain.isf(1e-60)];
  const index = b < Infinity ? Infinity : (30 * Math.LN10) / Math.log(x2 / x1);
  const raw = [1, 2, 3, 4].map((j): f64 => {
    if (!(index > j * (1 + 1e-9))) return Infinity;
    const opts = { absTol: 0, relTol: 1e-13 };
    // E[T^j] = a^j + integral over (a, b) of j t^(j - 1) S(t).
    const below = quadGK((t) => j * Math.pow(t, j - 1) * plain.sf(t), a, middle, opts);
    const top = b < Infinity ? Math.log(b / middle) : Infinity;
    const above = quadGK(
      (u) => {
        const t = middle * Math.exp(u);
        const s = t < Infinity ? plain.sf(t) : 0;
        return s === 0 ? 0 : j * Math.pow(t, j) * s;
      },
      0,
      top,
      opts
    );
    return Math.pow(a, j) + below + above;
  });
  const [m1, m2, m3, m4] = raw;
  const variance = m2 === Infinity ? (m1 === Infinity ? NaN : Infinity) : m2 - m1 * m1;
  const skewness =
    m3 === Infinity ? NaN : (m3 - 3 * m1 * m2 + 2 * m1 ** 3) / Math.pow(variance, 1.5);
  const kurtosis =
    m4 === Infinity
      ? NaN
      : (m4 - 4 * m1 * m3 + 6 * m1 * m1 * m2 - 3 * m1 ** 4) / (variance * variance) - 3;

  return shell(m1, [variance, skewness, kurtosis], densestPoint(plain, components, a, b));
}

/** Largest density over the quantiles of the components, refined by golden section steps. */
function densestPoint(law: Distribution, components: readonly Distribution[], a: f64, b: f64): f64 {
  const levels = Array.from({ length: 39 }, (_, i) => (i + 1) / 40);
  const grid = [...components.flatMap((d) => [...levels.map((p) => d.quantile(p)), d.mode]), a]
    .concat(b < Infinity ? [b] : [])
    .filter((t) => t >= a && t <= b)
    .sort((x, y) => x - y);
  let best = 0;
  grid.forEach((t, i) => {
    if (law.logpdf(t) > law.logpdf(grid[best])) best = i;
  });
  const g = (Math.sqrt(5) - 1) / 2;
  let lo = grid[Math.max(0, best - 1)];
  let hi = grid[Math.min(grid.length - 1, best + 1)];
  const top = grid[best];
  for (let i = 0; i < 100 && hi - lo > 1e-9 * hi; i++) {
    const c = hi - g * (hi - lo);
    const d = lo + g * (hi - lo);
    if (!(c > lo && d < hi)) break;
    if (law.logpdf(c) >= law.logpdf(d)) hi = d;
    else lo = c;
  }
  const refined = (lo + hi) / 2;
  return law.logpdf(refined) > law.logpdf(top) ? refined : top;
}
