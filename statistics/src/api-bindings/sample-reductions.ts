import { mathTyped, type UnitInstance } from '@danielsimonjr/mathts-core';
import * as kernels from '../descriptive-measures/cumulative-and-log-domain.js';
import {
  attachIntegralUnit,
  extractNumericOrUnitVector,
  isUnitValue,
  normalizeScalarUnit,
  packUnitVectorResult,
  vectorCoordinates,
  type NumericOrUnit,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  matrixVector,
  vectorResult,
  type VectorSignatures,
} from '@danielsimonjr/mathts-geometry/internal';

type Samples = readonly number[] | Float64Array;
type SampleInput = Samples | VectorMatrix;
type UnitSamples = readonly UnitInstance[] | readonly NumericOrUnit[];
type UnitSampleInput = SampleInput | UnitSamples;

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
function integrate(
  y: VectorMatrix,
  grid?: UnitSampleInput | NumericOrUnit
): ReturnType<typeof vectorResult>;
function integrate(y: UnitSamples, grid?: UnitSampleInput | NumericOrUnit): NumericOrUnit[];
function integrate(y: Samples, grid: UnitSamples | UnitInstance): NumericOrUnit[];
function integrate(
  y: UnitSampleInput,
  grid?: UnitSampleInput | NumericOrUnit
): NumericOrUnit[] | ReturnType<typeof vectorResult>;
function integrate(
  y: UnitSampleInput,
  grid?: UnitSampleInput | NumericOrUnit
): NumericOrUnit[] | ReturnType<typeof vectorResult> {
  const { values: yVals, unit: yUnit } = extractNumericOrUnitVector('cumtrapz', y, 'y');
  let xArg: number[] | number | undefined;
  let xUnit: UnitInstance | null = null;
  if (grid === undefined) {
    xArg = undefined;
  } else if (typeof grid === 'number') {
    xArg = grid;
  } else if (isUnitValue(grid)) {
    const scalar = normalizeScalarUnit('cumtrapz', grid, 'x');
    xArg = scalar.value;
    xUnit = scalar.unit;
  } else {
    const extracted = extractNumericOrUnitVector('cumtrapz', grid, 'x');
    xArg = extracted.values;
    xUnit = extracted.unit;
  }
  const raw = kernels.cumtrapz(yVals, xArg);
  if (yUnit === null && xUnit === null) {
    return matrixVector(y) ? vectorResult(y, raw) : raw;
  }
  const wrapped = raw.map((v) => attachIntegralUnit(v, yUnit, xUnit));
  return matrixVector(y) ? packUnitVectorResult(y, wrapped) : wrapped;
}
const cumulativeIntegral = mathTyped<VectorSignatures<NumericOrUnit[]>>('cumtrapz', {
  any: integrate,
  'any, any': integrate,
}) as typeof integrate;

const logSumExp = mathTyped('logsumexp', {
  any: (x: SampleInput) =>
    kernels.logsumexp(matrixVector(x) ? vectorCoordinates('logsumexp', x) : x),
}) as (x: SampleInput) => number;

export {
  cumulativeProduct as cumprod,
  cumulativeMax as cummax,
  cumulativeMin as cummin,
  normalizedExponential as softmax,
  cumulativeIntegral as cumtrapz,
  logSumExp as logsumexp,
};
