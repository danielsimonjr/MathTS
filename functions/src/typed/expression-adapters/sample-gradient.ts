import type { VectorSignatures } from '../../shared/vector-transform.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { gradient as sampleGradient } from '../../numeric/elementwise-and-fitting/gradient-and-hessian.js';
import { vectorCoordinates, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { vectorResult } from '../../shared/vector-transform.js';

type Samples = readonly number[] | Float64Array;
type Grid = number | Samples | VectorMatrix;

function run(y: Samples, x?: Grid): number[];
function run(y: VectorMatrix, x?: Grid): ReturnType<typeof vectorResult>;
function run(y: Samples | VectorMatrix, x?: Grid) {
  const grid = typeof x === 'object' && 'toArray' in x ? vectorCoordinates('gradient', x) : x;
  if (!('toArray' in y)) return sampleGradient(y, grid);
  return vectorResult(y, sampleGradient(vectorCoordinates('gradient', y), grid));
}

/** Estimate a sample gradient on a regular or explicit grid, retaining the samples' storage. */
const gradientOfSamples = mathTyped<VectorSignatures>('gradient', {
  any: run,
  'any, any': run,
}) as typeof run;
export { gradientOfSamples as gradient };
