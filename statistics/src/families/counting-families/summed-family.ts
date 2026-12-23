import { type Distribution, type f64 } from '../types.js';
import {
  defineDiscreteFamily,
  type DiscreteFamilySpec,
} from '../parametric-families/family-helper.js';

/** Log drop below the peak at which a term no longer counts. */
const CUTOFF = 45;
/** Limit on the terms of one sum. */
const MAX_TERMS = 50_000_000;

/**
 * `ln` of the sum of `exp(logTerm(j))` over the integers `lo <= j <= hi` for terms with one peak.
 *
 * The search climbs from `guess` to the peak with doubling steps and then adds outward until the
 * terms are below `exp(-45)` of the peak, so a sum far below the double range keeps its relative
 * accuracy.
 */
export function logSumUnimodal(
  logTerm: (j: number) => f64,
  lo: number,
  hi: number,
  guess: number
): f64 {
  if (!(lo <= hi)) return -Infinity;
  let peak = Math.min(hi, Math.max(lo, Math.floor(guess)));
  let top = logTerm(peak);
  if (Number.isNaN(top)) return NaN;
  for (const dir of [1, -1]) {
    let step = 1;
    while (step >= 1) {
      const next = Math.min(hi, Math.max(lo, peak + dir * step));
      const v = next === peak ? -Infinity : logTerm(next);
      if (v > top) {
        peak = next;
        top = v;
        step *= 2;
      } else {
        step = Math.floor(step / 2);
      }
    }
  }
  if (top === -Infinity) return -Infinity;
  let total = 1;
  for (const dir of [1, -1]) {
    for (let j = peak + dir, i = 0; j >= lo && j <= hi && i < MAX_TERMS; j += dir, i++) {
      const v = logTerm(j) - top;
      if (!(v > -CUTOFF)) break;
      total += Math.exp(v);
    }
  }
  return top + Math.log(total);
}

/** What a family with a unimodal mass function leaves to {@link defineSummedFamily}. */
export type SummedFamilySpec = Omit<DiscreteFamilySpec, 'cdf' | 'sf' | 'logcdf' | 'logsf'>;

/**
 * A counting family whose two tails are sums of the mass function. The cost of one tail is the
 * number of integers within the law, about ten standard deviations.
 */
export function defineSummedFamily(spec: SummedFamilySpec, loc: number = 0): Distribution {
  const [lo, hi] = spec.support;
  const logcdf = (k: number): f64 => Math.min(0, logSumUnimodal(spec.logpmf, lo, k, spec.mode));
  const logsf = (k: number): f64 => Math.min(0, logSumUnimodal(spec.logpmf, k + 1, hi, spec.mode));
  return defineDiscreteFamily(
    {
      ...spec,
      cdf: (k) => Math.exp(logcdf(k)),
      sf: (k) => Math.exp(logsf(k)),
      logcdf,
      logsf,
    },
    loc
  );
}

/**
 * A counting family on `lo .. lo + mass.length - 1` given by its table of probabilities. The table
 * is normalized; the moments come from it unless `closed` has them.
 */
export function defineTabulatedFamily(
  lo: number,
  mass: Float64Array,
  closed: Partial<Pick<DiscreteFamilySpec, 'mean' | 'variance' | 'skewness' | 'kurtosis'>> = {}
): Distribution {
  let total = 0;
  let mode = 0;
  for (let i = 0; i < mass.length; i++) {
    total += mass[i];
    if (mass[i] > mass[mode]) mode = i;
  }
  const p = mass.map((v) => v / total);
  const below = new Float64Array(p.length);
  const above = new Float64Array(p.length);
  let sum = 0;
  for (let i = 0; i < p.length; i++) below[i] = sum += p[i];
  sum = 0;
  for (let i = p.length - 1; i >= 0; i--) {
    above[i] = sum;
    sum += p[i];
  }
  const average = (f: (k: number) => f64): f64 => {
    let s = 0;
    for (let i = 0; i < p.length; i++) s += p[i] * f(lo + i);
    return s;
  };
  const mean = closed.mean ?? average((k) => k);
  const variance = closed.variance ?? average((k) => (k - mean) ** 2);
  return defineDiscreteFamily({
    support: [lo, lo + p.length - 1],
    logpmf: (k) => Math.log(p[k - lo]),
    pmf: (k) => p[k - lo],
    cdf: (k) => Math.min(1, below[k - lo]),
    sf: (k) => Math.min(1, above[k - lo]),
    mean,
    variance,
    skewness: closed.skewness ?? average((k) => (k - mean) ** 3) / variance ** 1.5,
    kurtosis: closed.kurtosis ?? average((k) => (k - mean) ** 4) / variance ** 2 - 3,
    mode: lo + mode,
  });
}
