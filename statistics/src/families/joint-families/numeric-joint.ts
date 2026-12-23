import { type Distribution, type f64 } from '../types.js';
import { tabulateDensity } from '../composed-families/density-table.js';
import { rvContinuous } from '../derived/rv-continuous.js';
import { quadGK } from '../family-core/quadrature.js';
import { vectorSampler } from '../multivariate-families/vector-sampler.js';
import { openUniform } from '../parametric-families/family-helper.js';
import { marginalMethod, readPoint, type JointDistribution } from './joint-distribution.js';

/** Largest number of nested integrals. */
const MAX_NESTED = 3;

/** A joint law that is known through its density alone. */
export interface NumericJointDistribution extends JointDistribution {
  /** Integral of the density over the support. */
  total: () => f64;
}

/** Relative accuracy of a table of an integral that is itself accurate to about 1e-10. */
const TABLE_TOLERANCE = 1e-9;

/**
 * The law of one component, from a table of its density: every value of that density is an integral,
 * and a quantile needs many. An infinite interval is mapped to a finite one.
 */
function tabulatedMarginal(
  f: (x: number[]) => f64,
  [a, b]: readonly [f64, f64],
  center: f64,
  spread: f64
): Distribution {
  const s = 4 * (spread > 0 && spread < Infinity ? spread : 1);
  /** `[x(t), x'(t)]`, `t` from the first to the second number of `range`. */
  let map = (t: f64): [f64, f64] => [t, 1];
  let back = (x: f64): f64 => x;
  let range: [f64, f64] = [a, b];
  if (a === -Infinity && b === Infinity) {
    range = [-1, 1];
    map = (t) => [center + (s * t) / (1 - t * t), (s * (1 + t * t)) / (1 - t * t) ** 2];
    back = (x) => {
      const y = (x - center) / s;
      return Number.isFinite(y) ? (2 * y) / (1 + Math.hypot(1, 2 * y)) : Math.sign(y);
    };
  } else if (a > -Infinity && b === Infinity) {
    range = [0, 1];
    map = (t) => [a + (s * t) / (1 - t), s / (1 - t) ** 2];
    back = (x) => (x === Infinity ? 1 : (x - a) / (x - a + s));
  } else if (a === -Infinity) {
    range = [0, 1];
    map = (t) => [b - (s * (1 - t)) / t, s / t ** 2];
    back = (x) => (x === -Infinity ? 0 : s / (b - x + s));
  }
  const table = tabulateDensity(
    (t) => {
      const [x, slope] = map(t);
      const v = f([x]);
      return v === 0 ? 0 : v * slope;
    },
    ...range,
    TABLE_TOLERANCE
  );
  return rvContinuous({
    pdf: (x) => f([x]),
    cdf: (x) => Math.min(1, table.cdf(back(x))),
    sf: (x) => Math.min(1, table.sf(back(x))),
    support: [a, b],
  });
}

/**
 * A joint law that only its normalized density defines. Everything else is numeric: the marginal
 * densities by nested adaptive quadrature (about 1e-9 relative), the samples by inversion of one
 * conditional law after the other, which takes milliseconds per draw.
 *
 * @param fn - Name of the caller, for the messages
 * @param pdf - Normalized density
 * @param support - Interval of each component
 * @param known - Moments that are known already, which also place the quadrature
 */
export function jointFromDensity(
  fn: string,
  pdf: (x: number[]) => f64,
  support: readonly (readonly [f64, f64])[],
  known?: { mean: readonly f64[]; cov?: readonly (readonly f64[])[] }
): NumericJointDistribution {
  const d = support.length;
  const center = support.map(([a, b], i) => {
    const m = known?.mean[i];
    if (m !== undefined && Number.isFinite(m)) return m;
    if (Number.isFinite(a) && Number.isFinite(b)) return (a + b) / 2;
    return Number.isFinite(a) ? a + 1 : Number.isFinite(b) ? b - 1 : 0;
  });
  const options = { absTol: 1e-13, relTol: 1e-10, maxSubdivisions: 60 };
  const inside = (x: readonly number[]): boolean =>
    x.every((v, i) => v >= support[i][0] && v <= support[i][1]);
  const density = (x: number[]): f64 => (inside(x) ? pdf(x) : 0);
  /** Integral over the components `free`, the others held at `x`. */
  const integrate = (f: (x: number[]) => f64, x: number[], free: readonly number[]): f64 => {
    if (free.length === 0) return f(x);
    const [i, ...rest] = free;
    const [a, b] = support[i];
    const slice = (t: f64): f64 => {
      const y = x.slice();
      y[i] = t;
      return integrate(f, y, rest);
    };
    return quadGK(slice, a, b, options, center[i]);
  };
  const all = support.map((_, i) => i);
  const requireFew = (count: number): void => {
    if (count > MAX_NESTED) {
      throw new RangeError(`${fn}: more than ${MAX_NESTED} components to integrate numerically`);
    }
  };
  const marginalDensity = (indices: readonly number[]): ((x: number[]) => f64) => {
    const rest = all.filter((i) => !indices.includes(i));
    requireFew(rest.length);
    return (x) => {
      const y = center.slice();
      indices.forEach((i, at) => (y[i] = x[at]));
      return indices.every((i) => y[i] >= support[i][0] && y[i] <= support[i][1])
        ? integrate(pdf, y, rest)
        : 0;
    };
  };
  const expectation = (g: (x: number[]) => f64): f64 => {
    requireFew(d - 1);
    return integrate((x) => g(x) * pdf(x), center.slice(), all);
  };
  let mean: f64[] | undefined;
  let cov: f64[][] | undefined;
  const meanOf = (): f64[] => (mean ??= all.map((i) => expectation((x) => x[i])));
  const one = (i: number): Distribution => {
    if (d === 1) return rvContinuous({ pdf: (x) => density([x]), support: support[0] });
    const spread = known?.cov ? Math.sqrt(known.cov[i][i]) : 1;
    return tabulatedMarginal(marginalDensity([i]), support[i], center[i], spread);
  };
  const laws: Distribution[] = [];
  return {
    dimension: d,
    discrete: false,
    total: () => expectation(() => 1),
    pdf: (x) => {
      const y = readPoint(fn, x, d);
      return y.some(Number.isNaN) ? NaN : density(y);
    },
    logpdf: (x) => {
      const y = readPoint(fn, x, d);
      return y.some(Number.isNaN) ? NaN : Math.log(density(y));
    },
    get mean(): f64[] {
      return known ? [...known.mean] : meanOf();
    },
    get cov(): f64[][] {
      if (known?.cov) return known.cov.map((row) => [...row]);
      const m = meanOf();
      return (cov ??= all.map((i) =>
        all.map((j) => expectation((x) => (x[i] - m[i]) * (x[j] - m[j])))
      ));
    },
    entropy: () => {
      requireFew(d - 1);
      const g = (x: number[]): f64 => {
        const f = pdf(x);
        return f > 0 ? -f * Math.log(f) : 0;
      };
      return integrate(g, center.slice(), all);
    },
    marginal: marginalMethod(fn, d, one, (indices) =>
      jointFromDensity(
        fn,
        marginalDensity(indices),
        indices.map((i) => support[i])
      )
    ),
    sampleWith: vectorSampler((rng) => {
      const x = center.slice();
      for (let i = 0; i < d; i++) {
        // The law of component i given the ones before it, up to a constant.
        if (i === 0) x[0] = (laws[0] ??= one(0)).quantile(openUniform(rng));
        else {
          const rest = all.slice(i + 1);
          const slice = (t: f64): f64 => {
            const y = x.slice();
            y[i] = t;
            return integrate(pdf, y, rest);
          };
          x[i] = invertSlice(slice, support[i], center[i], openUniform(rng));
        }
      }
      return x;
    }),
  };
}

/** The point where the integral of `f` from the lower bound is `u` times the whole integral. */
function invertSlice(f: (t: f64) => f64, [a, b]: readonly [f64, f64], center: f64, u: f64): f64 {
  const options = { absTol: 0, relTol: 1e-9, maxSubdivisions: 60 };
  const below = quadGK(f, a, center, options);
  const target = u * (below + quadGK(f, center, b, options));
  let [lo, hi] = [a, b];
  let x = center;
  let value = below;
  for (let i = 0, step = 1; i < 200; i++) {
    const gap = value - target;
    if (Math.abs(gap) <= 1e-9 * (below + target)) break;
    if (gap > 0) hi = x;
    else lo = x;
    const slope = f(x);
    let next = slope > 0 ? x - gap / slope : NaN;
    if (!(next > lo && next < hi)) {
      if (lo === -Infinity) next = x - step;
      else if (hi === Infinity) next = x + step;
      else next = (lo + hi) / 2;
      step *= 2;
    }
    value += quadGK(f, x, next, options);
    if (Math.abs(next - x) <= 1e-12 * (1 + Math.abs(x))) return next;
    x = next;
  }
  return x;
}
