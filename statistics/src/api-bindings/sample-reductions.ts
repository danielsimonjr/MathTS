import { mathTyped } from '@danielsimonjr/mathts-core';
import * as kernels from '../descriptive-measures/cumulative-and-log-domain.js';
import { vectorCoordinates, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  matrixVector,
  vectorResult,
  type VectorSignatures,
} from '@danielsimonjr/mathts-geometry/internal';

type Samples = readonly number[] | Float64Array;
type SampleInput = Samples | VectorMatrix;

function scan(name: string, kernel: (samples: Samples) => number[]) {
  function run(x: Samples): number[];
  function run(x: VectorMatrix): ReturnType<typeof vectorResult>;
  function run(x: SampleInput) {
    return matrixVector(x) ? vectorResult(x, kernel(vectorCoordinates(name, x))) : kernel(x);
  }
  return mathTyped<VectorSignatures>(name, { any: run }) as typeof run;
}

const cumulativeProduct = scan('cumprod', kernels.cumprod);
const cumulativeMax = scan('cummax', kernels.cummax);
const cumulativeMin = scan('cummin', kernels.cummin);
const normalizedExponential = scan('softmax', kernels.softmax);

function integrate(y: Samples, grid?: SampleInput | number): number[];
function integrate(y: VectorMatrix, grid?: SampleInput | number): ReturnType<typeof vectorResult>;
function integrate(y: SampleInput, grid?: SampleInput | number) {
  const x = matrixVector(grid) ? vectorCoordinates('cumtrapz', grid) : grid;
  if (!matrixVector(y)) return kernels.cumtrapz(y, x);
  return vectorResult(y, kernels.cumtrapz(vectorCoordinates('cumtrapz', y), x));
}
const cumulativeIntegral = mathTyped<VectorSignatures>('cumtrapz', {
  any: integrate,
  'any, any': integrate,
}) as typeof integrate;

type LogSumExpFn = {
  (x: SampleInput): number;
  (
    x: SampleInput | readonly unknown[],
    options: kernels.LogSumExpOptions & { returnSign: true }
  ): [kernels.NDArray, kernels.NDArray];
  (x: SampleInput | readonly unknown[], options?: kernels.LogSumExpOptions): kernels.NDArray;
};
function runLogSumExpAny(
  x: SampleInput | readonly unknown[],
  options?: kernels.LogSumExpOptions
): kernels.NDArray | [kernels.NDArray, kernels.NDArray] {
  const input =
    matrixVector(x) && options === undefined
      ? vectorCoordinates('logsumexp', x)
      : x !== null && typeof x === 'object' && 'toArray' in x && typeof x.toArray === 'function'
        ? x.toArray()
        : x;
  return kernels.logsumexpUnknown(input, options);
}

const logSumExp = mathTyped('logsumexp', {
  any: (x: SampleInput | readonly unknown[]) => runLogSumExpAny(x),
  'any, any': (x: SampleInput | readonly unknown[], options: kernels.LogSumExpOptions) =>
    runLogSumExpAny(x, options),
}) as LogSumExpFn;

export {
  cumulativeProduct as cumprod,
  cumulativeMax as cummax,
  cumulativeMin as cummin,
  normalizedExponential as softmax,
  cumulativeIntegral as cumtrapz,
  logSumExp as logsumexp,
};
