/**
 * `polyfit` of Unit samples: the numeric fit, with the unit of every result put back.
 *
 * @packageDocumentation
 */

import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  attachUnitScale,
  combineUnitScales,
  derivedUnitScale,
  extractNumericOrUnitVector,
  offsetFreeUnit,
  polynomialCoefficientScales,
  wrapUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import type { PolyFitOptions, PolyFitResult, PolyFitStructure } from './polyfit-types.js';

/** {@link PolyFitOptions} for Unit samples; the weights may have a unit (`w = 1/sigma`). */
export interface UnitPolyFitOptions extends Omit<PolyFitOptions, 'w'> {
  /** Weights of the residuals: plain numbers, or Units such as the inverse of the unit of `y`. */
  w?: readonly NumericOrUnit[];
}

/** {@link PolyFitResult} for Unit samples. */
export interface UnitPolyFitResult extends Omit<
  PolyFitResult,
  'coefficients' | 'residuals' | 'cov' | 'mu' | 'S'
> {
  /**
   * Coefficients in the requested order: that of `x^k` has the unit of `y` over the unit of `x`
   * to the power `k`, and with `normalize` every one has the unit of `y`.
   */
  coefficients: NumericOrUnit[];
  /** `[rss]` in the square of the unit of the (weighted) residuals, or `[]`. */
  residuals: NumericOrUnit[];
  /** Covariance; entry `(i, j)` has the product of the units of the two coefficients. */
  cov?: NumericOrUnit[][];
  /** `[mean(x), sampleStd(x)]` in the unit of `x`. */
  mu?: [NumericOrUnit, NumericOrUnit];
  /** The QR structure; `R` stays in plain numbers for the units of the first samples. */
  S: Omit<PolyFitStructure, 'normr'> & { normr: NumericOrUnit };
}

const differenceUnit = (u: UnitInstance | null): UnitInstance | null =>
  u === null ? null : offsetFreeUnit(u);

/** Fit Unit samples with `fit`, the numeric `polyfit`. */
export function polyfitWithUnits(
  fit: (
    x: number[],
    y: number[],
    deg: number,
    options?: PolyFitOptions
  ) => number[] | PolyFitResult,
  x: unknown,
  y: unknown,
  deg: number,
  options?: UnitPolyFitOptions
): NumericOrUnit[] | UnitPolyFitResult {
  const xs = extractNumericOrUnitVector('polyfit', x, 'x');
  const ys = extractNumericOrUnitVector('polyfit', y, 'y');
  const w =
    options?.w === undefined ? undefined : extractNumericOrUnitVector('polyfit', options.w, 'w');
  const res = fit(
    xs.values,
    ys.values,
    deg,
    options === undefined ? undefined : { ...options, w: w?.values }
  );

  const powers = Array.from({ length: deg + 1 }, (_, k) =>
    options?.order === 'descending' ? deg - k : k
  );
  const xUnit = options?.normalize ? null : xs.unit;
  const scales = polynomialCoefficientScales(ys.unit, xUnit, deg);
  const attach = (c: readonly number[]): NumericOrUnit[] =>
    c.map((v, i) => attachUnitScale(v, scales[powers[i]]));
  if (Array.isArray(res)) return attach(res);

  const yScale = derivedUnitScale(differenceUnit(ys.unit), null);
  const wScale = derivedUnitScale(w?.unit ?? null, null);
  const residual = combineUnitScales(yScale, wScale, 'multiply');
  const { coefficients, residuals, cov, mu, S, ...rest } = res;
  const out: UnitPolyFitResult = {
    ...rest,
    coefficients: attach(coefficients),
    residuals: residuals.map((v) =>
      attachUnitScale(v, combineUnitScales(residual, residual, 'multiply'))
    ),
    S: { ...S, normr: attachUnitScale(S.normr, residual) },
  };
  if (cov !== undefined) {
    // The unscaled matrix is (VᵀW²V)⁻¹: it has the unit of 1/w where the scaled one has that of y.
    const yOrW = options?.cov === 'unscaled' ? combineUnitScales(1, wScale, 'divide') : yScale;
    const parts = polynomialCoefficientScales(null, differenceUnit(xUnit), deg).map((s) =>
      combineUnitScales(yOrW, s, 'multiply')
    );
    out.cov = cov.map((row, i) =>
      row.map((v, j) =>
        attachUnitScale(v, combineUnitScales(parts[powers[i]], parts[powers[j]], 'multiply'))
      )
    );
  }
  if (mu !== undefined) {
    out.mu = [wrapUnit(mu[0], xs.unit), wrapUnit(mu[1], differenceUnit(xs.unit))];
  }
  return out;
}
