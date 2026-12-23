/**
 * Fit rules of `fitdist` for the families that issue #1678 added: Logistic, Loglogistic, Nakagami,
 * NegativeBinomial, Rician, Stable and tLocationScale. None has a closed-form estimate, so each rule
 * gives start values for the likelihood search. When the maximum is on the boundary of the
 * parameter space (Stable with `alpha = 2`, Rician with `s = 0`), the information matrix is
 * singular there, so the covariance and the limits are NaN.
 *
 * @packageDocumentation
 */
import { type FitData } from '../likelihood-estimation/start-values.js';
import { type FitRule } from './fit-rule.js';

/** Mean of `f(x)` over the weighted sample. */
const mean = (d: FitData, f: (x: number) => number): number =>
  d.x.reduce((acc, v, i) => acc + d.freq[i] * f(v), 0) / d.n;

/** Unbiased standard deviation of `f(x)`; 1 when it is 0. */
const deviation = (d: FitData, f: (x: number) => number): number => {
  const m = mean(d, f);
  return Math.sqrt((mean(d, (x) => (f(x) - m) ** 2) * d.n) / Math.max(1, d.n - 1)) || 1;
};

/** Smallest observation with at least the share `p` of the sample at or below it. */
const quantile = (d: FitData, p: number): number => {
  const order = d.x.map((_, i) => i).sort((i, j) => d.x[i] - d.x[j]);
  let count = 0;
  const at = order.find((i) => (count += d.freq[i]) >= p * d.n) ?? order[order.length - 1];
  return d.x[at];
};

const identity = (x: number): number => x;
const square = (x: number): number => x * x;
const isPositive = { accepts: (x: number) => x > 0, requires: 'positive data' };
const isAny = { accepts: () => true, requires: 'finite data' };

/** Moment estimate of the logistic law of `f(x)`. */
const logisticStart = (d: FitData, f: (x: number) => number): number[] => [
  mean(d, f),
  (Math.sqrt(3) * deviation(d, f)) / Math.PI,
];

/** Fit rules by the canonical name of the family. */
export const SHAPE_FIT_RULES: Readonly<Record<string, FitRule>> = {
  Logistic: { ...isAny, scales: ['real', 'log'], start: (d) => logisticStart(d, identity) },
  Loglogistic: { ...isPositive, scales: ['real', 'log'], start: (d) => logisticStart(d, Math.log) },
  Nakagami: {
    ...isPositive,
    scales: ['log', 'log'],
    // x^2 has a gamma law with the shape mu and the mean omega.
    start: (d) => {
      const omega = mean(d, square);
      return [Math.max(0.5, (omega / deviation(d, square)) ** 2), omega];
    },
    waldScales: ['real', 'log'],
  },
  NegativeBinomial: {
    accepts: (x) => Number.isInteger(x) && x >= 0,
    requires: 'non-negative integer data',
    scales: ['log', 'logit'],
    start: (d) => {
      const m = mean(d, identity);
      const excess = mean(d, (x) => (x - m) ** 2) - m;
      if (d.isComplete && !(excess > 0)) {
        // The likelihood then increases to that of the Poisson law as R grows.
        throw new RangeError(
          'fitdist: NegativeBinomial requires a variance above the mean; fit a Poisson law'
        );
      }
      const r = m ** 2 / Math.max(excess, 1e-2 * m);
      return [r, r / (r + m)];
    },
    waldScales: ['real', 'real'],
  },
  Rician: {
    ...isPositive,
    scales: ['log', 'log'],
    // E x^2 = s^2 + 2 sigma^2, and the variance is near sigma^2 for a large s.
    start: (d) => {
      const power = mean(d, square);
      const variance = Math.min(deviation(d, identity) ** 2, 0.45 * power);
      return [Math.sqrt(power - 2 * variance), Math.sqrt(variance)];
    },
  },
  Stable: {
    ...isAny,
    scales: ['log', 'real', 'log', 'real'],
    start: (d) => [
      1.7,
      0.01,
      0.7 * (quantile(d, 0.75) - quantile(d, 0.25)) || deviation(d, identity),
      quantile(d, 0.5),
    ],
    waldScales: ['real', 'real', 'log', 'real'],
  },
  tLocationScale: {
    ...isAny,
    scales: ['real', 'log', 'log'],
    start: (d) => [
      quantile(d, 0.5),
      (quantile(d, 0.75) - quantile(d, 0.25)) / 1.45 || deviation(d, identity),
      5,
    ],
  },
};
