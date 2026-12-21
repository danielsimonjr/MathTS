import { scaledDeviationSums } from '@danielsimonjr/mathts-core/factory-substrate';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { erfcScalar } from '@danielsimonjr/mathts-core/special';
import {
  numberVector,
  vectorCoordinates,
  type ScientificVector,
} from '@danielsimonjr/mathts-matrix/internal';
import { type f64, _mean, _variance } from './shared.js';

// =============================================================================
// Wave E — Anderson-Darling, D'Agostino normaltest, Friedman, two-way ANOVA,
// multiple-comparison correction (statistics gap-closure)
// =============================================================================

/** Biased (population) skewness and Pearson kurtosis of a sample. */
function _skewKurt(a: f64[]): { skew: f64; kurtPearson: f64 } {
  const n = a.length;
  // The standardized moments do not change when the data is divided by an exact power of 2: see
  // `scaledDeviationSums` (#1280).
  const { m2, m3, m4 } = scaledDeviationSums(a, (x) => _mean(x));
  const mu2 = m2 / n;
  return { skew: m3 / n / Math.pow(mu2, 1.5), kurtPearson: m4 / n / (mu2 * mu2) };
}

/** Normality-test result (statistic + p-value). */
export interface NormalityTestResult {
  statistic: f64;
  pValue: f64;
}

/**
 * Anderson-Darling test for normality. Returns the A^2 statistic (matching
 * scipy.stats.anderson, standardized with the ddof=1 sample std) and a p-value
 * from the D'Agostino-Stephens approximation on the small-sample-corrected A^2*.
 */
function andersonDarlingTestImpl(dataInput: ScientificVector): NormalityTestResult {
  const data = vectorCoordinates('andersonDarlingTest', dataInput);
  const n = data.length;
  if (n < 8) throw new Error('andersonDarlingTest: need at least 8 observations');
  const sorted = data.slice().sort((p, q) => p - q);
  const mean = _mean(sorted);
  const s = Math.sqrt(_variance(sorted, 1));
  // Accurate Φ via erfc (the shared _normalCDF is only ~7 digits) so the A²
  // statistic matches scipy to full precision.
  const phi = (z: f64): f64 => 0.5 * erfcScalar(-z / Math.SQRT2);
  let sumTerm = 0;
  for (let i = 0; i < n; i++) {
    const wi = (sorted[i] - mean) / s;
    const wj = (sorted[n - 1 - i] - mean) / s;
    sumTerm += ((2 * (i + 1) - 1) / n) * (Math.log(phi(wi)) + Math.log(1 - phi(wj)));
  }
  const a2 = -n - sumTerm;
  const a2s = a2 * (1 + 0.75 / n + 2.25 / (n * n));
  let p: f64;
  if (a2s < 0.2) p = 1 - Math.exp(-13.436 + 101.14 * a2s - 223.73 * a2s * a2s);
  else if (a2s < 0.34) p = 1 - Math.exp(-8.318 + 42.796 * a2s - 59.938 * a2s * a2s);
  else if (a2s < 0.6) p = Math.exp(0.9177 - 4.279 * a2s - 1.38 * a2s * a2s);
  else if (a2s < 10) p = Math.exp(1.2937 - 5.709 * a2s + 0.0186 * a2s * a2s);
  else p = 0;
  return { statistic: a2, pValue: Math.max(0, Math.min(1, p)) };
}

export const andersonDarlingTest = /* @__PURE__ */ mathTyped('andersonDarlingTest', {
  any: andersonDarlingTestImpl,
}) as typeof andersonDarlingTestImpl;

/**
 * D'Agostino-Pearson omnibus normality test (scipy.stats.normaltest):
 * K2 = Z1^2 + Z2^2 (skew + kurtosis Z-tests), chi-square with 2 df, p = e^(-K2/2).
 */
export const dagostinoTest = /* @__PURE__ */ mathTyped('dagostinoTest', {
  any: dagostinoTestValue,
}) as typeof dagostinoTestValue;

function dagostinoTestValue(sample: ScientificVector): NormalityTestResult {
  const data = numberVector('dagostinoTest', sample);
  const n = data.length;
  if (n < 8) throw new Error('dagostinoTest: need at least 8 observations');
  const { skew, kurtPearson } = _skewKurt(data);
  const y = skew * Math.sqrt(((n + 1) * (n + 3)) / (6 * (n - 2)));
  const beta2 =
    (3 * (n * n + 27 * n - 70) * (n + 1) * (n + 3)) / ((n - 2) * (n + 5) * (n + 7) * (n + 9));
  const w2 = -1 + Math.sqrt(2 * (beta2 - 1));
  const delta = 1 / Math.sqrt(0.5 * Math.log(w2));
  const alpha = Math.sqrt(2 / (w2 - 1));
  const yy = y === 0 ? 1 : y;
  const z1 = delta * Math.log(yy / alpha + Math.sqrt((yy / alpha) * (yy / alpha) + 1));
  const E = (3 * (n - 1)) / (n + 1);
  const varb2 = (24 * n * (n - 2) * (n - 3)) / ((n + 1) * (n + 1) * (n + 3) * (n + 5));
  const xx = (kurtPearson - E) / Math.sqrt(varb2);
  const sqrtbeta1 =
    ((6 * (n * n - 5 * n + 2)) / ((n + 7) * (n + 9))) *
    Math.sqrt((6 * (n + 3) * (n + 5)) / (n * (n - 2) * (n - 3)));
  const A = 6 + (8 / sqrtbeta1) * (2 / sqrtbeta1 + Math.sqrt(1 + 4 / (sqrtbeta1 * sqrtbeta1)));
  const term1 = 1 - 2 / (9 * A);
  const denom = 1 + xx * Math.sqrt(2 / (A - 4));
  const term2 = Math.sign(denom) * Math.cbrt((1 - 2 / A) / Math.abs(denom));
  const z2 = (term1 - term2) / Math.sqrt(2 / (9 * A));
  const k2 = z1 * z1 + z2 * z2;
  return { statistic: k2, pValue: Math.exp(-k2 / 2) };
}
