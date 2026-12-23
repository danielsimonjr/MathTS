import { isMatrix, mathTyped } from '@danielsimonjr/mathts-core';
import {
  attachUnitScale,
  extractNumericOrUnitVector,
  holdsUnits,
  packUnitVectorResult,
  polynomialCoefficientScales,
  type NumericOrUnit,
  type NumericOrUnitVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { binaryVectorTransform } from '@danielsimonjr/mathts-geometry/internal';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import { acceleration } from '../api-bindings/acceleration.js';
// polyFit - Least-Squares Polynomial Fitting (WASM-routed, Slice 5.4)
// =============================================================================

const polyFitCore = /* @__PURE__ */ binaryVectorTransform(
  'polyFit',
  function (xs: number[], ys: number[], degree: number): number[] {
    if (xs.length !== ys.length || xs.length < degree + 1) {
      throw new Error('polyFit requires more data points than polynomial degree');
    }
    const xsF = toSamples('polyFit', xs, 'xs');
    const ysF = toSamples('polyFit', ys, 'ys');

    if (acceleration.polyFit && xs.length >= acceleration.polyFitThreshold) {
      try {
        const result = acceleration.polyFit(xsF, ysF, degree);
        return Array.from(result);
      } catch {
        // fall through to JS path
      }
    }

    // --- JS path (normal equations + Gaussian elimination) ---
    const n = xs.length;
    const m = degree + 1;

    const VtV: number[][] = Array.from({ length: m }, () => new Array(m).fill(0));
    const Vty: number[] = new Array(m).fill(0);

    for (let i = 0; i < n; i++) {
      const powers: number[] = new Array(2 * m);
      powers[0] = 1;
      for (let p = 1; p < 2 * m; p++) {
        powers[p] = powers[p - 1] * xs[i];
      }
      for (let j = 0; j < m; j++) {
        for (let k = 0; k < m; k++) {
          VtV[j][k] += powers[j + k];
        }
        Vty[j] += powers[j] * ys[i];
      }
    }

    const A = VtV.map((row, i) => [...row, Vty[i]]);

    for (let col = 0; col < m; col++) {
      let maxRow = col;
      let maxVal = Math.abs(A[col][col]);
      for (let row = col + 1; row < m; row++) {
        if (Math.abs(A[row][col]) > maxVal) {
          maxVal = Math.abs(A[row][col]);
          maxRow = row;
        }
      }
      if (maxRow !== col) {
        [A[col], A[maxRow]] = [A[maxRow], A[col]];
      }
      if (Math.abs(A[col][col]) < 1e-14) {
        throw new Error('polyFit: rank-deficient system (all xs equal or collinear)');
      }
      for (let row = col + 1; row < m; row++) {
        const factor = A[row][col] / A[col][col];
        for (let j = col; j <= m; j++) {
          A[row][j] -= factor * A[col][j];
        }
      }
    }

    const coeffs = new Array(m);
    for (let i = m - 1; i >= 0; i--) {
      coeffs[i] = A[i][m];
      for (let j = i + 1; j < m; j++) {
        coeffs[i] -= A[i][j] * coeffs[j];
      }
      coeffs[i] /= A[i][i];
    }

    return coeffs;
  },
  'number'
);

/** {@link polyFit} of Unit samples: coefficient `k` has the unit `yUnit / xUnit^k`. */
function polyFitUnits(xs: unknown, ys: unknown, degree: number): unknown {
  const x = extractNumericOrUnitVector('polyFit', xs, 'xs');
  const y = extractNumericOrUnitVector('polyFit', ys, 'ys');
  const scales = polynomialCoefficientScales(y.unit, x.unit, degree);
  const fitted = (polyFitCore(x.values, y.values, degree) as number[]).map((c, k) =>
    attachUnitScale(c, scales[k]!)
  );
  const owner = [xs, ys].find((v) => isMatrix(v));
  return owner === undefined ? fitted : packUnitVectorResult(owner as VectorMatrix, fitted);
}

/**
 * Least-squares polynomial fit.
 *
 * Fits a polynomial of given degree to data points (`[a0, a1, ..., a_degree]`).
 * When `acceleration.polyFit && xs.length >= acceleration.polyFitThreshold` (1024),
 * the 3-argument form dispatches to the AssemblyScript WASM backend.
 * When `@danielsimonjr/mathts-functions` is loaded, passing a 4th options object
 * `{ w?, rcond?, full?, cov?, order?, normalize? }` delegates to the full `polyfit`
 * implementation.
 *
 * Samples may be Units. Coefficient `k` then has the unit `yUnit / xUnit^k`, in the units of the
 * first samples, and it is a plain number when that unit is dimensionless.
 *
 * @param xs - x-coordinates
 * @param ys - y-values
 * @param degree - Polynomial degree (must be < number of data points)
 * @param options - Optional fitting options (requires `@danielsimonjr/mathts-functions`)
 * @returns Array of coefficients `[a0, a1, ..., a_degree]` (or fit result object with options)
 *
 * @example
 * polyFit([0, 1, 2, 3], [0, 1, 4, 9], 2) // => ~[0, 0, 1] (x^2)
 */
export const polyFit = /* @__PURE__ */ mathTyped('polyFit', {
  'any, any, number': (xs: unknown, ys: unknown, degree: number): unknown =>
    holdsUnits(xs) || holdsUnits(ys)
      ? polyFitUnits(xs, ys, degree)
      : (polyFitCore as (a: unknown, b: unknown, n: number) => unknown)(xs, ys, degree),
  'any, any, number, Object': (
    xs: unknown,
    ys: unknown,
    degree: number,
    options: Record<string, unknown>
  ): unknown => {
    if (acceleration.polyFitWithOptions) {
      return Reflect.apply(acceleration.polyFitWithOptions, undefined, [xs, ys, degree, options]);
    }
    throw new Error('polyFit: options form requires @danielsimonjr/mathts-functions');
  },
}) as typeof polyFitCore & {
  (xs: NumericOrUnitVector, ys: NumericOrUnitVector, degree: number): NumericOrUnit[];
  (xs: unknown, ys: unknown, degree: number, options: Record<string, unknown>): unknown;
};
