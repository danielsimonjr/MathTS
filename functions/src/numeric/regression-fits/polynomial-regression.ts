/**
 * Multivariate polynomial regression (Mathcad `polyfit`, `polycoeff`,
 * `polyfitc`, `polyfitstat`).
 */

import { fSF, studentTTwoSidedP } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { toNumericMatrix, type SplineVectorInput } from '../splines-and-interpolation/helpers.js';
import {
  assertEnoughData,
  requireProbability,
  finiteVector,
  factorGram,
  quadraticForm,
  readPredictors,
  solveDesign,
  sumSquares,
  tFactor,
  type PredictorInput,
} from './fit-kernel.js';

/**
 * Terms of a polynomial model:
 *
 * - a number `n`: all products of the variables with total degree up to `n`
 * - a text such as `'A B AB AA'`: `A` is the first variable, `B` the second; the separators are
 *   spaces, commas, colons and semicolons, and the constant is always included
 * - a matrix with one row of exponents per term; a zero row is the constant
 */
export type PolynomialTerms = number | string | readonly (readonly number[])[];

interface PolynomialFit {
  exponents: number[][];
  labels: string[];
  coefficients: number[];
  /** `(XᵀX)⁻¹ = G Gᵀ` */
  factor: number[][];
  design: number[][];
  y: number[];
  width: number;
}

const letter = (j: number): string => String.fromCharCode(65 + j);

function label(row: readonly number[]): string {
  const text = row.map((n, j) => letter(j).repeat(n)).join('');
  return text === '' ? '1' : text;
}

function readTerms(fnName: string, terms: PolynomialTerms, width: number): number[][] {
  if (typeof terms === 'number') {
    if (!Number.isInteger(terms) || terms < 0) {
      throw new RangeError(`${fnName}: the degree must be a non-negative integer`);
    }
    const out: number[][] = [];
    const fill = (row: number[], left: number): void => {
      if (row.length === width - 1) {
        out.push([...row, left]);
        return;
      }
      for (let n = left; n >= 0; n--) fill([...row, n], left - n);
    };
    for (let total = 0; total <= terms; total++) fill([], total);
    return out;
  }
  if (typeof terms === 'string') {
    if (width > 26) throw new RangeError(`${fnName}: text terms allow at most 26 variables`);
    const out = [new Array<number>(width).fill(0)];
    for (const word of terms.split(/[\s,:;]+/).filter(Boolean)) {
      const row = new Array<number>(width).fill(0);
      for (const c of word.toUpperCase()) {
        const j = c.charCodeAt(0) - 65;
        if (j < 0 || j >= width) {
          throw new RangeError(`${fnName}: the term ${word} names a variable that X does not have`);
        }
        row[j]++;
      }
      out.push(row);
    }
    return out;
  }
  const rows = toNumericMatrix(fnName, terms, 'M');
  if (rows.length === 0 || rows.some((r) => r.length !== width)) {
    throw new RangeError(`${fnName}: M must have one column per variable`);
  }
  if (rows.some((r) => r.some((v) => !Number.isInteger(v) || v < 0))) {
    throw new RangeError(`${fnName}: M must hold non-negative integers`);
  }
  return rows;
}

const termValue = (row: readonly number[], x: readonly number[]): number =>
  row.reduce((acc, n, j) => acc * x[j] ** n, 1);

function fitPolynomial(
  fnName: string,
  X: PredictorInput,
  Y: SplineVectorInput,
  terms: PolynomialTerms
): PolynomialFit {
  const { rows, width } = readPredictors(fnName, X, 'X');
  const points = rows.map((r) => finiteVector(fnName, typeof r === 'number' ? [r] : r, 'X'));
  const y = finiteVector(fnName, Y, 'Y');
  if (points.length !== y.length) {
    throw new RangeError(`${fnName}: X has ${points.length} rows, Y has ${y.length}`);
  }
  if (points.some((r) => r.length !== width) || width === 0) {
    throw new RangeError(`${fnName}: X must be a rectangular matrix`);
  }
  const exponents = readTerms(fnName, terms, width);
  const labels = exponents.map(label);
  if (new Set(labels).size !== labels.length) {
    throw new RangeError(`${fnName}: the same term occurs twice`);
  }
  assertEnoughData(fnName, y.length, exponents.length);
  const design = points.map((x) => exponents.map((row) => termValue(row, x)));
  const { beta, factor, rank } = solveDesign(design, y);
  if (rank < exponents.length) {
    throw new RangeError(`${fnName}: the data do not determine all ${exponents.length} terms`);
  }
  return { exponents, labels, coefficients: beta, factor, design, y, width };
}

/** Fitted polynomial; call it with one value per variable. */
export interface PolynomialRegressionFunction {
  (...x: number[]): number;
  /** Term labels: `'1'`, `'A'`, `'AB'`, ... */
  readonly terms: readonly string[];
  /** Exponents of the variables per term. */
  readonly exponents: readonly (readonly number[])[];
  /** Coefficients of the terms. */
  readonly coefficients: readonly number[];
}

/** Regression form of `polyfit`. @internal */
export function polynomialRegression(
  X: PredictorInput,
  Y: SplineVectorInput,
  terms: PolynomialTerms
): PolynomialRegressionFunction {
  const { exponents, labels, coefficients, width } = fitPolynomial('polyfit', X, Y, terms);
  const f = (...x: number[]): number => {
    if (x.length !== width) throw new RangeError(`polyfit: expected ${width} arguments`);
    return exponents.reduce((acc, row, k) => acc + coefficients[k] * termValue(row, x), 0);
  };
  return Object.assign(f, { terms: labels, exponents, coefficients });
}

/**
 * Coefficients of a multivariate polynomial regression (Mathcad `polycoeff`).
 *
 * @param X - Vector, or matrix with one column per variable
 * @param Y - Responses
 * @param terms - Degree, term text or exponent matrix, see {@link PolynomialTerms}
 * @returns One row `[term label, coefficient]` per term
 *
 * @example
 * polycoeff([[0, 0], [1, 0], [0, 1], [1, 1]], [1, 3, 4, 6], 'A B');
 * // [['1', 1], ['A', 2], ['B', 3]]
 */
export function polycoeff(
  X: PredictorInput,
  Y: SplineVectorInput,
  terms: PolynomialTerms
): [string, number][] {
  const { labels, coefficients } = fitPolynomial('polycoeff', X, Y, terms);
  return labels.map((name, k) => [name, coefficients[k]]);
}

/** One term of {@link polyfitc}. */
export interface PolynomialTermStatistics {
  /** Label: `'1'` for the constant, `'A'`, `'AB'`, ... */
  term: string;
  /** Coefficient. */
  coefficient: number;
  /** Standard error. */
  stdError: number;
  /** Lower confidence limit. */
  ciLow: number;
  /** Upper confidence limit. */
  ciHigh: number;
  /** Variance inflation factor; `NaN` for the constant. */
  vif: number;
  /** t statistic. */
  t: number;
  /** Two-sided p-value. */
  p: number;
}

function termStatistics(fit: PolynomialFit, level: number): PolynomialTermStatistics[] {
  const { coefficients, design, factor, labels, y } = fit;
  const dof = y.length - labels.length;
  const rss = sumSquares(residualsOf(fit));
  const covariance = factorGram(factor, dof > 0 ? rss / dof : NaN);
  const t = tFactor(level, dof);
  const constant = labels.indexOf('1');
  return labels.map((term, k) => {
    const c = coefficients[k];
    const se = Math.sqrt(covariance[k][k]);
    let vif = NaN;
    if (k !== constant) {
      // VIF = SS(column) * (XᵀX)⁻¹[k][k], about the mean when the model has a constant.
      const column = design.map((row) => row[k]);
      const mean = constant < 0 ? 0 : column.reduce((a, b) => a + b, 0) / column.length;
      vif = sumSquares(column.map((v) => v - mean)) * sumSquares(factor[k]);
    }
    return {
      term,
      coefficient: c,
      stdError: se,
      ciLow: c - t * se,
      ciHigh: c + t * se,
      vif,
      t: c / se,
      p: dof > 0 ? studentTTwoSidedP(c / se, dof) : NaN,
    };
  });
}

function residualsOf({ coefficients, design, y }: PolynomialFit): number[] {
  return y.map((v, i) => v - design[i].reduce((acc, d, k) => acc + d * coefficients[k], 0));
}

/**
 * Coefficients of a multivariate polynomial regression with standard errors,
 * confidence limits and t tests (Mathcad `polyfitc`).
 *
 * @param X - Vector, or matrix with one column per variable
 * @param Y - Responses
 * @param terms - Degree, term text or exponent matrix, see {@link PolynomialTerms}
 * @param conf - Confidence level (default `0.95`)
 * @returns One record per term
 *
 * @example
 * polyfitc(X, Y, 'A B AB', 0.9)[1].ciLow;
 */
export function polyfitc(
  X: PredictorInput,
  Y: SplineVectorInput,
  terms: PolynomialTerms,
  conf = 0.95
): PolynomialTermStatistics[] {
  const level = requireProbability('polyfitc', 'conf', conf);
  return termStatistics(fitPolynomial('polyfitc', X, Y, terms), level);
}

/** One row of the analysis of variance of {@link polyfitstat}. */
export interface PolynomialAnovaRow {
  /** Source of the variation. */
  source: 'Regression' | 'Residual' | 'Total';
  /** Degrees of freedom. */
  df: number;
  /** Sum of squares. */
  ss: number;
  /** Mean square. */
  ms: number;
  /** F statistic (regression row). */
  f?: number;
  /** p-value of the F statistic (regression row). */
  p?: number;
}

/** Diagnostics of one observation of {@link polyfitstat}. */
export interface PolynomialRunDiagnostics {
  /** Zero-based index of the observation. */
  run: number;
  /** Observed response. */
  actual: number;
  /** Predicted response. */
  predicted: number;
  /** Residual. */
  residual: number;
  /** Leverage. */
  leverage: number;
  /** Internally studentized residual. */
  studentized: number;
  /** Externally studentized residual (R-student). */
  rStudent: number;
  /** Cook's distance. */
  cooksDistance: number;
  /** Scaled change of the prediction without the observation. */
  dffits: number;
}

/** Result of {@link polyfitstat}. */
export interface PolynomialFitStatistics {
  /** Coefficient of determination. */
  rSquared: number;
  /** Adjusted coefficient of determination. */
  adjustedRSquared: number;
  /** Predicted coefficient of determination, from the leave-one-out residuals. */
  predictedRSquared: number;
  /** Sum of the squared leave-one-out residuals. */
  press: number;
  /** Standard error of the regression. */
  stdError: number;
  /** Statistics of the terms, as from {@link polyfitc}. */
  coefficients: PolynomialTermStatistics[];
  /** Analysis of variance. */
  anova: PolynomialAnovaRow[];
  /** Diagnostics per observation. */
  diagnostics: PolynomialRunDiagnostics[];
}

/**
 * Regression statistics of a multivariate polynomial fit (Mathcad `polyfitstat`).
 *
 * The total sum of squares is about the mean when the model has a constant.
 *
 * @param X - Vector, or matrix with one column per variable
 * @param Y - Responses
 * @param terms - Degree, term text or exponent matrix, see {@link PolynomialTerms}
 * @param conf - Confidence level of the coefficient limits (default `0.95`)
 * @returns Model statistics, terms, analysis of variance and diagnostics
 *
 * @example
 * const s = polyfitstat(X, Y, 2);
 * s.predictedRSquared;
 * s.anova[0].p;
 */
export function polyfitstat(
  X: PredictorInput,
  Y: SplineVectorInput,
  terms: PolynomialTerms,
  conf = 0.95
): PolynomialFitStatistics {
  const fnName = 'polyfitstat';
  const level = requireProbability(fnName, 'conf', conf);
  const fit = fitPolynomial(fnName, X, Y, terms);
  const { design, factor, labels, y } = fit;
  const n = y.length;
  const p = labels.length;
  assertEnoughData(fnName, n, p, 1);
  const residuals = residualsOf(fit);
  const hasConstant = labels.includes('1');
  const mean = hasConstant ? y.reduce((a, b) => a + b, 0) / n : 0;
  const total = sumSquares(y.map((v) => v - mean));
  const rss = sumSquares(residuals);
  const dfTotal = n - (hasConstant ? 1 : 0);
  const dfModel = p - (hasConstant ? 1 : 0);
  const dof = n - p;
  const mse = rss / dof;
  const f = (total - rss) / dfModel / mse;
  const inverse = factorGram(factor);
  let press = 0;
  const diagnostics = residuals.map((residual, i): PolynomialRunDiagnostics => {
    const leverage = quadraticForm(inverse, design[i]);
    press += (residual / (1 - leverage)) ** 2;
    const studentized = residual / Math.sqrt(mse * (1 - leverage));
    const rest = (rss - residual ** 2 / (1 - leverage)) / (dof - 1);
    const rStudent = residual / Math.sqrt(rest * (1 - leverage));
    return {
      run: i,
      actual: y[i],
      predicted: y[i] - residual,
      residual,
      leverage,
      studentized,
      rStudent,
      cooksDistance: (studentized ** 2 * leverage) / ((1 - leverage) * p),
      dffits: rStudent * Math.sqrt(leverage / (1 - leverage)),
    };
  });
  return {
    rSquared: 1 - rss / total,
    adjustedRSquared: 1 - (mse * dfTotal) / total,
    predictedRSquared: 1 - press / total,
    press,
    stdError: Math.sqrt(mse),
    coefficients: termStatistics(fit, level),
    anova: [
      {
        source: 'Regression',
        df: dfModel,
        ss: total - rss,
        ms: (total - rss) / dfModel,
        f,
        p: dfModel > 0 ? fSF(f, dfModel, dof) : NaN,
      },
      { source: 'Residual', df: dof, ss: rss, ms: mse },
      { source: 'Total', df: dfTotal, ss: total, ms: total / dfTotal },
    ],
    diagnostics,
  };
}
