import { type Distribution, type f64 } from '../types.js';
import { rvDiscrete } from '../derived/rv-discrete.js';
import { assertOptions, finiteSample } from '../parametric-families/data-families.js';
import { survival, type SurvivalOptions } from '../../survival-analysis/kaplan-meier.js';

/** Options of {@link survivalDist}. */
export type SurvivalDistOptions = Pick<SurvivalOptions, 'censoring' | 'event' | 'weights'>;

/** The law of a product-limit estimate. */
export interface SurvivalDistribution extends Distribution {
  /** Mass that the estimate leaves after the last event because the last times are censored. */
  readonly residual: f64;
}

/**
 * Distribution of a lifetime, estimated from right-censored data by the product-limit (Kaplan-Meier)
 * method. Wolfram: `SurvivalDistribution[data]` for `EventData` with right censoring.
 *
 * It is a discrete law with a mass at every event time. When the largest time is censored, the
 * estimate does not reach 0; the mass that remains, `residual`, goes to the largest time (the rule
 * of Efron), so the moments are finite.
 *
 * @param times - Non-negative event and censoring times
 * @param options - `censoring` (1 for a censored time) or `event` (1 for an event), and `weights`
 * @returns A {@link SurvivalDistribution}
 *
 * @example
 * ```ts
 * survivalDist([1, 2, 3, 4], { censoring: [0, 1, 0, 0] }).sf(3); // 0.375
 * ```
 */
export function survivalDist(
  times: ArrayLike<number>,
  options: SurvivalDistOptions = {}
): SurvivalDistribution {
  const fn = 'survivalDist';
  assertOptions(fn, options, ['censoring', 'event', 'weights']);
  const t = finiteSample(fn, times, 'times');
  const estimate = survival(t, options);
  const values: number[] = [];
  const probs: f64[] = [];
  let before = 1;
  estimate.survival.forEach((s, i) => {
    if (before > s) {
      values.push(estimate.time[i]);
      probs.push(before - s);
    }
    before = s;
  });
  if (before > 0) {
    const last = Math.max(...t);
    if (values[values.length - 1] === last) probs[probs.length - 1] += before;
    else {
      values.push(last);
      probs.push(before);
    }
  }
  return Object.assign(rvDiscrete({ values, probs }), { residual: before });
}
