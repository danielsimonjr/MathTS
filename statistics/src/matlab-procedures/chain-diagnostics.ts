/** Summary of one variable of Markov chains. */
export interface ChainDiagnostics {
  /** Mean over all draws. */
  mean: number;
  /** Monte Carlo standard error of the mean, `sd / sqrt(ess)`. */
  mcse: number;
  /** Standard deviation over all draws. */
  sd: number;
  /** 5 % quantile. */
  q5: number;
  /** 95 % quantile. */
  q95: number;
  /** Effective sample size from the autocorrelations. */
  ess: number;
  /** Gelman-Rubin statistic; near 1 when the chains agree, NaN for one chain. */
  rhat: number;
}

const average = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;

const variance = (v: readonly number[]): number => {
  const m = average(v);
  return v.reduce((s, a) => s + (a - m) ** 2, 0) / (v.length - 1);
};

/** Linear interpolation of the order statistics (NumPy's default quantile). */
function quantile(sorted: readonly number[], p: number): number {
  const at = p * (sorted.length - 1);
  const i = Math.min(Math.floor(at), sorted.length - 2);
  return sorted[i] + (at - i) * (sorted[i + 1] - sorted[i]);
}

/**
 * Effective sample size of chains of equal length: the variance of the mean from the combined
 * autocorrelations, truncated by Geyer's initial positive and monotone sequences.
 */
function effectiveSize(chains: readonly (readonly number[])[], maxLag: number): number {
  const draws = chains[0].length;
  const all = chains.length * draws;
  const means = chains.map(average);
  /** Mean over the chains of the autocovariance (divisor `draws`) at a lag. */
  const autocovariance = (lag: number): number =>
    average(
      chains.map((c, k) => {
        let s = 0;
        for (let i = lag; i < draws; i++) s += (c[i] - means[k]) * (c[i - lag] - means[k]);
        return s / draws;
      })
    );
  const within = (autocovariance(0) * draws) / (draws - 1);
  const total = (within * (draws - 1)) / draws + (chains.length > 1 ? variance(means) : 0);
  if (!(total > 0)) return all;
  const rho = (lag: number): number => 1 - (within - autocovariance(lag)) / total;
  // Sums of the pairs (rho(2k), rho(2k + 1)): positive, then not increasing.
  let previous = 1 + rho(1);
  let sum = 0;
  let tail = 0;
  for (let lag = 2; previous > 0; lag += 2) {
    sum += previous;
    if (lag + 1 > Math.min(maxLag, draws - 2)) break;
    const even = rho(lag);
    const pair = even + rho(lag + 1);
    if (!(pair > 0)) {
      tail = Math.max(0, even);
      break;
    }
    previous = Math.min(previous, pair);
  }
  const tau = Math.max(2 * sum - 1 + tail, 1 / Math.log10(all));
  return all / tau;
}

/** Diagnostics of each variable of one or more chains of draws. */
export function chainDiagnostics(
  fn: string,
  input: readonly (readonly number[])[] | readonly (readonly (readonly number[])[])[],
  variables: number,
  maxLag: number
): ChainDiagnostics[] {
  if (!Array.isArray(input) || !Array.isArray(input[0])) {
    throw new TypeError(`${fn}: chains must be a matrix of draws or an array of them`);
  }
  const chains = (Array.isArray(input[0][0]) ? input : [input]) as readonly (readonly number[][])[];
  const draws = chains[0].length;
  if (draws < 4) throw new RangeError(`${fn}: a chain must have at least 4 draws`);
  for (const chain of chains) {
    if (chain.length !== draws) throw new RangeError(`${fn}: the chains must have equal lengths`);
    if (chain.some((x) => x.length !== variables || !x.every(Number.isFinite))) {
      throw new RangeError(`${fn}: each draw must have ${variables} finite numbers`);
    }
  }
  return Array.from({ length: variables }, (_, j) => {
    const columns = chains.map((chain) => chain.map((x) => x[j]));
    const all = columns.flat();
    const sorted = all.slice().sort((a, b) => a - b);
    const sd = Math.sqrt(variance(all));
    const ess = effectiveSize(columns, maxLag);
    const within = average(columns.map(variance));
    const pooled = ((draws - 1) / draws) * within + variance(columns.map(average));
    return {
      mean: average(all),
      mcse: sd / Math.sqrt(ess),
      sd,
      q5: quantile(sorted, 0.05),
      q95: quantile(sorted, 0.95),
      ess,
      rhat: chains.length > 1 ? Math.sqrt(pooled / within) : NaN,
    };
  });
}
