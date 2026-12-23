/** Weighted samples, and the start values of the extreme value fits. */

/** Weighted sample that a fit reads. */
export interface FitData {
  x: number[];
  censored: boolean[];
  freq: number[];
  /** Number of observations, with multiplicity. */
  n: number;
  /** Number of exact (not censored) observations. */
  events: number;
  isComplete: boolean;
}

/** Weighted mean of `f(x)`. */
export const fitDataMean = (d: FitData, f: (x: number) => number = (x) => x): number =>
  d.x.reduce((acc, v, i) => acc + d.freq[i] * f(v), 0) / d.n;

/** Unbiased variance of `f(x)`. */
export const fitDataVariance = (d: FitData, f: (x: number) => number = (x) => x): number => {
  const m = fitDataMean(d, f);
  return d.x.reduce((acc, v, i) => acc + d.freq[i] * (f(v) - m) ** 2, 0) / Math.max(1, d.n - 1);
};

const EULER_GAMMA = 0.5772156649015329;

/** Moment start values of the (minimum) extreme value law of `f(x)`. */
export const extremeValueStart = (d: FitData, f: (x: number) => number): [number, number] => {
  const sigma = Math.sqrt(fitDataVariance(d, f) * 6) / Math.PI || 1;
  return [fitDataMean(d, f) + EULER_GAMMA * sigma, sigma];
};

/** First three L-moments of the sample, for the GEV and generalized Pareto start values. */
const sampleLMoments = (d: FitData): [number, number, number] => {
  const sorted = d.x.flatMap((v, i) => new Array<number>(d.freq[i]).fill(v)).sort((a, b) => a - b);
  const n = sorted.length;
  let [b0, b1, b2] = [0, 0, 0];
  sorted.forEach((v, i) => {
    b0 += v / n;
    if (n > 1) b1 += (v * i) / (n * (n - 1));
    if (n > 2) b2 += (v * i * (i - 1)) / (n * (n - 1) * (n - 2));
  });
  return [b0, 2 * b1 - b0, 6 * b2 - 6 * b1 + b0];
};

/** Start values `[k, sigma, mu]` of a generalized extreme value law. */
export const generalizedExtremeValueStart = (d: FitData): [number, number, number] => {
  // Hosking's L-moment estimate.
  const [l1, l2, l3] = sampleLMoments(d);
  const c = 2 / (3 + l3 / l2) - Math.LN2 / Math.log(3);
  const k = Math.max(-0.4, Math.min(0.4, -(7.859 * c + 2.9554 * c * c)));
  const sigma = l2 / Math.LN2;
  const mu = l1 - EULER_GAMMA * sigma;
  // The Gumbel law (k = 0) has every observation in its support.
  return [d.x.every((x) => 1 + (k * (x - mu)) / sigma > 0) ? k : 0, sigma, mu];
};

/** Start values `[k, sigma, theta]` of a generalized Pareto law with the threshold `theta`. */
export const generalizedParetoStart = (d: FitData, theta: number): [number, number, number] => {
  const m = fitDataMean(d) - theta;
  const ratio = (m * m) / (fitDataVariance(d) || m * m);
  const k = Math.max(-0.4, Math.min(0.4, (1 - ratio) / 2));
  // The upper end point must be above the largest observation.
  const largest = d.x.reduce((a, b) => Math.max(a, b)) - theta;
  return [k, Math.max(m * (1 - k), k < 0 ? -1.01 * k * largest : 0), theta];
};
