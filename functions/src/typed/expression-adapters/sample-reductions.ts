import type { VectorSignatures } from '../../shared/vector-transform.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { isNativeMatrix } from '@danielsimonjr/mathts-matrix';
import * as kernels from '../../numeric/elementwise-and-fitting/cumulative-and-log-domain.js';
import { isMatrix } from '../../shared/is.js';
import { vectorCoordinates, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { vectorResult } from '../../shared/vector-transform.js';

type Samples = readonly number[] | Float64Array;
type SampleInput = Samples | VectorMatrix;

function matrixSamples(x: unknown): x is VectorMatrix {
  return isMatrix(x) || isNativeMatrix(x);
}

function scan(name: string, kernel: (samples: Samples) => number[]) {
  function run(x: Samples): number[];
  function run(x: VectorMatrix): ReturnType<typeof vectorResult>;
  function run(x: SampleInput) {
    return matrixSamples(x) ? vectorResult(x, kernel(vectorCoordinates(name, x))) : kernel(x);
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
  const x = matrixSamples(grid) ? vectorCoordinates('cumtrapz', grid) : grid;
  if (!matrixSamples(y)) return kernels.cumtrapz(y, x);
  return vectorResult(y, kernels.cumtrapz(vectorCoordinates('cumtrapz', y), x));
}
const cumulativeIntegral = mathTyped<VectorSignatures>('cumtrapz', {
  any: integrate,
  'any, any': integrate,
}) as typeof integrate;

const logSumExp = mathTyped('logsumexp', {
  any: (x: SampleInput) =>
    kernels.logsumexp(matrixSamples(x) ? vectorCoordinates('logsumexp', x) : x),
}) as (x: SampleInput) => number;

export {
  cumulativeProduct as cumprod,
  cumulativeMax as cummax,
  cumulativeMin as cummin,
  normalizedExponential as softmax,
  cumulativeIntegral as cumtrapz,
  logSumExp as logsumexp,
};
