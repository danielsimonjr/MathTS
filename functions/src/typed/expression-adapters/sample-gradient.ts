import type { VectorSignatures } from '../../shared/vector-transform.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { gradient as sampleGradient } from '../../numeric/elementwise-and-fitting/gradient-and-hessian.js';
import { vectorCoordinates, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector, vectorResult } from '../../shared/vector-transform.js';
import type { AxisSpacing, GradientOptions } from '../../numeric/differentiation/gradient-nd.js';
import type {
  NDNumericArray,
  NDNumericInput,
} from '../../numeric/differentiation/nd-array-utils.js';

type Samples = readonly number[] | Float64Array;
type GridArg = AxisSpacing | VectorMatrix | GradientOptions | undefined;

function unwrapGridArg(arg: GridArg): AxisSpacing | GradientOptions | undefined {
  if (arg !== undefined && typeof arg === 'object' && arg !== null && matrixVector(arg)) {
    return vectorCoordinates('gradient', arg);
  }
  return arg as AxisSpacing | GradientOptions | undefined;
}

function run(y: Samples, x?: GridArg, opts?: GradientOptions): number[];
function run(y: VectorMatrix, x?: GridArg, opts?: GradientOptions): ReturnType<typeof vectorResult>;
function run(y: NDNumericInput, ...args: GridArg[]): NDNumericArray | NDNumericArray[];
function run(
  y: Samples | VectorMatrix | NDNumericInput,
  ...args: GridArg[]
): NDNumericArray | NDNumericArray[] | ReturnType<typeof vectorResult> {
  const mappedArgs = args.map(unwrapGridArg);
  if (matrixVector(y)) {
    const res = sampleGradient(vectorCoordinates('gradient', y), ...mappedArgs);
    if (Array.isArray(res) && res.every((v) => typeof v === 'number')) {
      return vectorResult(y, res);
    }
    return res;
  }
  return sampleGradient(y, ...mappedArgs);
}

/** Estimate a 1-D or N-D sample gradient on a regular or explicit grid, retaining 1-D Matrix storage. */
const gradientOfSamples = mathTyped<VectorSignatures>('gradient', {
  any: run,
  'any, any': run,
  'any, any, any': run,
  'any, any, any, any': run,
  'any, any, any, any, any': run,
}) as typeof run;
export { gradientOfSamples as gradient };
