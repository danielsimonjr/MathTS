/**
 * The inverse of the continuous wavelet transform `cwt` (#1622).
 *
 * `cwt` maps a signal of `n` samples to one row of `n` values for each scale, so the rows are a
 * redundant, linear image of the signal. The inverse is the weighted least-squares solution. The
 * weights are the measure `da/a^2` of the inversion formula of the transform: with them the
 * normal operator is close to a multiple of the identity in the band that the scales cover, and
 * the conjugate gradient method needs few steps.
 *
 * @packageDocumentation
 */

import { mathTyped, NumericError } from '@danielsimonjr/mathts-core';
import { factoryIsSparseMatrix as isSparseMatrix } from '@danielsimonjr/mathts-core/factory-substrate';
import { isNativeMatrix } from '@danielsimonjr/mathts-matrix';
import {
  denseOfSize,
  vectorCoordinates,
  type ScientificVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';
import { sampledWavelet } from './wavelet-transforms.js';

/** One scale: the samples of its wavelet, the offset of the `same` convolution and the weight. */
interface ScaleRow {
  psi: number[];
  start: number;
  weight: number;
}

/** The weights `d(ln a)/a` of the scales, by the trapezoidal rule on the sorted logarithms. */
function scaleWeights(scales: readonly number[]): number[] {
  const order = scales.map((_, i) => i).sort((i, j) => scales[i] - scales[j]);
  const logs = order.map((i) => Math.log(scales[i]));
  const weights = new Array<number>(scales.length);
  const last = order.length - 1;
  order.forEach((index, k) => {
    const width = (logs[Math.min(k + 1, last)] - logs[Math.max(k - 1, 0)]) / 2;
    weights[index] = (width > 0 ? width : 1) / scales[index];
  });
  return weights;
}

/** The row of the transform at one scale. */
function applyRow({ psi, start }: ScaleRow, x: Float64Array): Float64Array {
  const n = x.length;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    const from = Math.max(0, i + start - n + 1);
    const to = Math.min(psi.length - 1, i + start);
    for (let j = from; j <= to; j++) sum += psi[j] * x[i + start - j];
    out[i] = sum;
  }
  return out;
}

/** Add `weight` times the adjoint of the row operator, applied to `y`, to `out`. */
function addAdjoint({ psi, start, weight }: ScaleRow, y: Float64Array, out: Float64Array): void {
  const n = y.length;
  for (let k = 0; k < n; k++) {
    let sum = 0;
    const from = Math.max(0, start - k);
    const to = Math.min(psi.length - 1, n - 1 + start - k);
    for (let j = from; j <= to; j++) sum += psi[j] * y[k + j - start];
    out[k] += weight * sum;
  }
}

function squaredNorm(v: Float64Array): number {
  let sum = 0;
  for (const x of v) sum += x * x;
  return sum;
}

/** The least-squares signal, by the conjugate gradient method on the normal equations (CGLS). */
function leastSquaresSignal(rows: ScaleRow[], data: Float64Array[], n: number): number[] {
  const residual = data.map((row) => Float64Array.from(row));
  const adjoint = (values: Float64Array[]): Float64Array => {
    const out = new Float64Array(n);
    rows.forEach((row, i) => addAdjoint(row, values[i], out));
    return out;
  };
  const x = new Float64Array(n);
  let gradient = adjoint(residual);
  const direction = Float64Array.from(gradient);
  let gamma = squaredNorm(gradient);
  const goal = gamma * 1e-26;
  for (let step = 0; step < 20 * n + 100 && gamma > goal; step++) {
    const image = rows.map((row) => applyRow(row, direction));
    const curvature = image.reduce((sum, v, i) => sum + rows[i].weight * squaredNorm(v), 0);
    if (!(curvature > 0)) break;
    const alpha = gamma / curvature;
    for (let k = 0; k < n; k++) x[k] += alpha * direction[k];
    residual.forEach((r, i) => r.forEach((v, k) => (r[k] = v - alpha * image[i][k])));
    gradient = adjoint(residual);
    const next = squaredNorm(gradient);
    for (let k = 0; k < n; k++) direction[k] = gradient[k] + (next / gamma) * direction[k];
    gamma = next;
  }
  if (!(gamma <= goal * 1e8)) {
    throw new NumericError('icwt: the least-squares iteration did not converge');
  }
  return Array.from(x);
}

function icwtArray(coeffs: number[][], scales: number[], wavelet: string = 'ricker'): number[] {
  if (wavelet !== 'ricker' && wavelet !== 'morlet') {
    throw new RangeError(`icwt: unsupported wavelet "${wavelet}"`);
  }
  if (coeffs.length !== scales.length || scales.length === 0) {
    throw new RangeError(
      `icwt: one row for each scale is necessary, got ${coeffs.length} rows and ${scales.length} scales`
    );
  }
  for (const scale of scales) {
    if (!(scale > 0 && Number.isFinite(scale))) {
      throw new RangeError(`icwt: scales must be positive and finite, got ${scale}`);
    }
  }
  const n = coeffs[0].length;
  for (const row of coeffs) {
    if (row.length !== n) throw new RangeError('icwt: every row must have the same length');
    if (!row.every(Number.isFinite)) throw new RangeError('icwt: coefficients must be finite');
  }
  if (n === 0) return [];
  const weights = scaleWeights(scales);
  const rows = scales.map((scale, i): ScaleRow => {
    const psi = sampledWavelet(wavelet, scale, n);
    return { psi, start: Math.floor((psi.length - 1) / 2), weight: weights[i] };
  });
  return leastSquaresSignal(
    rows,
    coeffs.map((row) => Float64Array.from(row)),
    n
  );
}

function icwtValue(
  coeffs: NativeMatrixInput<number[][]>,
  scales: ScientificVector,
  wavelet?: string
): number[] | OutputMatrix {
  const rows = nativeMatrixRows(coeffs) as number[][];
  if (!Array.isArray(rows) || !rows.every((row) => Array.isArray(row) || ArrayBuffer.isView(row))) {
    throw new TypeError('icwt: the coefficients must be a matrix with one row for each scale');
  }
  const signal = icwtArray(rows, vectorCoordinates('icwt', scales), wavelet);
  if (matrixVector(coeffs)) {
    // The rows of a table give the signal no orientation, so a dense table of mathjs gives a list.
    const isList = !isNativeMatrix(coeffs) && !isSparseMatrix(coeffs);
    return isList ? denseOfSize(signal, [signal.length]) : vectorResult(coeffs, signal);
  }
  return matrixVector(scales) ? vectorResult(scales, signal) : signal;
}

/**
 * The inverse continuous wavelet transform: the signal whose `cwt` at the given scales is closest
 * to the coefficients, in the least-squares sense.
 *
 * For the output of `cwt` this is the signal itself, as far as the scales show it: with one or
 * two coarse scales the fast parts of a signal are lost, and the result is then the solution of
 * smallest norm.
 *
 * @param coeffs - one row for each scale, as `cwt` gives them
 * @param scales - the scales of the rows, each above 0
 * @param wavelet - 'ricker' (default) or 'morlet'
 * @returns the signal
 * @throws {RangeError} for a wrong shape, scale, wavelet name or coefficient
 *
 * @example
 * icwt(cwt([1, 3, 2, 5], [0.5, 1, 2]), [0.5, 1, 2]) // about [1, 3, 2, 5]
 */
export const icwt = /* @__PURE__ */ mathTyped('icwt', {
  'any, any': icwtValue,
  'any, any, string | undefined': icwtValue,
}) as ((coeffs: number[][], scales: number[], wavelet?: string) => number[]) &
  ((coeffs: VectorMatrix, scales: ScientificVector, wavelet?: string) => OutputMatrix) &
  ((coeffs: number[][], scales: VectorMatrix, wavelet?: string) => OutputMatrix);
