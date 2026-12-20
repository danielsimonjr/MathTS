type MustBeFalse<T extends false> = T;
import { index, isIndex, type Index } from '@danielsimonjr/mathts-compat';
import { quantileSeq } from '@danielsimonjr/mathts-compat';
import {
  all,
  diff,
  bignumber,
  chain,
  create,
  num,
  den,
  complex,
  Complex,
  type PolarCoordinates,
  ceil,
  sum,
  floor,
  fix,
  round,
  lup,
  qr,
  schur,
  eigs,
  slu,
  sparse,
  type LUDecomposition,
  type QRDecomposition,
  type SchurDecomposition,
  type SLUDecomposition,
  Fraction,
  fraction,
  matrix as makeMatrix,
  matrixFromRows,
  mean,
  row,
  column,
  matrixFromColumns,
  matrixFromFunction,
  multiply,
  rotationMatrix,
  type MatrixFromFunctionCallback,
  type BigNumber,
  type MathArray,
  type MathCollection,
  type MathScalarType,
  type MathType,
  unit,
  type Matrix,
  type MatrixStorageFormat,
} from '@danielsimonjr/mathts-compat';

import { max, median, min, mode, unit as makeUnit, type Unit } from '@danielsimonjr/mathts-compat';
import { add, gcd, std, subtract, variance } from '@danielsimonjr/mathts-compat';

import { concat as joinCollections } from '@danielsimonjr/mathts-compat';

const matrixStorage: MatrixStorageFormat = 'dense';
const matrixNumbers: MathArray<number> = [
  [6, 8],
  [2, 3],
];
const numericMatrix: Matrix<number> = makeMatrix(matrixNumbers, matrixStorage);
export const decimalGcd: BigNumber = gcd(bignumber(-12), bignumber(8));
export const arrayGcd: number[][] = create(all).gcd([[4, 9]], [[6, 3]]);
export const matrixGcd: Matrix<number> = gcd([numericMatrix, numericMatrix]);

export const numericCollection: MathCollection<number> = numericMatrix;
export const numericValues: MathArray<number> = numericMatrix.clone().toArray();

const joined = joinCollections([1, 2, 3], [1], [4, 5]);
export const modalValues = create(all).mode(joined);
export const stacked: MathCollection = create(all).concat([[1, 2]], [[3, 4]], bignumber(0));
export const mixed: MathCollection = joinCollections([[1, 2]], numericMatrix, 0);

const decimalMatrix = create(all).matrix([bignumber(7), bignumber(8)]);
export const decimalCollection: MathCollection<BigNumber> = decimalMatrix;
export const decimalValues: MathArray<BigNumber> = decimalMatrix.valueOf();

export const wrongCollection = numericMatrix;
export type WrongCollectionRejected = MustBeFalse<
  [typeof wrongCollection] extends [MathCollection<string>] ? true : false
>;
export const wrongValues = decimalMatrix.toArray();
export type WrongValuesRejected = MustBeFalse<
  [typeof wrongValues] extends [MathArray<number>] ? true : false
>;

export const least: number = min(4, 3, 2);
export const greatestLength: Unit = max([makeUnit('3 cm'), makeUnit('5 cm')]);
export const decimalMinimum: BigNumber = create(all).min(bignumber(4), bignumber(2));
export const columnMaxima: number[] = create(all).max(
  [
    [1, 2],
    [3, 4],
  ],
  0
);

export const stdRows: number[] = std(
  [
    [1, 2],
    [3, 4],
  ],
  1,
  'biased'
);
export const varianceVector: number = create(all).variance([1, 2, 3], bignumber(0));
export const decimalVariance: BigNumber = variance([bignumber(1), bignumber(2)]);
export const stdBigints: number = create(all).std([1n, 2n, 3n]);

export const tiedModes: number[] = mode<number>(1, 2, 2, 3, 3);
export const nestedModes: number[] = create(all).mode<number>([
  [1, 2],
  [2, 2],
]);
export const middleLength: Unit = median(makeUnit('5 cm'), makeUnit('10 cm'));
export const middleLengthArray: Unit = create(all).median([makeUnit('5 cm'), makeUnit('10 cm')]);

export const rational: Fraction = fraction(2n, 3n);
export const rationalSum: Fraction = new Fraction(2, 3).add(1).clone();
export const rationalMatrix: Matrix<Fraction> = makeMatrix([rationalSum]);
export const rationalFromInstance: Fraction = create(all).fraction(bignumber('0.25'));

const configured = create(all);
const sparseNumbers = sparse([
  [2, 1],
  [1, 4],
]);
export const naturalSparseLu: SLUDecomposition<null> = slu(sparseNumbers, 0, 0.5);
export const orderedSparseLu: SLUDecomposition<number[]> = configured.slu(sparseNumbers, 2, 0.5);
export const sparseLower = orderedSparseLu.L.toArray();
const spectrum = eigs([[bignumber(2)]], { eigenvectors: false, precision: bignumber('1e-12') });
export const firstEigenvalue = spectrum.values[0];
export type SpectrumOmitsEigenvectors = MustBeFalse<
  'eigenvectors' extends keyof typeof spectrum ? true : false
>;
const matrixSpectrum = configured.eigs(sparseNumbers, { eigenvectors: false });
export const matrixEigenvalues = matrixSpectrum.values.toArray();
export type MatrixSpectrumOmitsEigenvectors = MustBeFalse<
  'eigenvectors' extends keyof typeof matrixSpectrum ? true : false
>;
export const defaultEigenvector = eigs([[1]]).eigenvectors[0].vector;
declare const dynamicEigenvectors: boolean;
const dynamicSpectrum = configured.eigs([[1]], { eigenvectors: dynamicEigenvectors });
export const possibleEigenvector = dynamicSpectrum.eigenvectors?.[0].vector;
export type DynamicEigenvectorsNeedPresenceCheck = MustBeFalse<
  undefined extends (typeof dynamicSpectrum)['eigenvectors'] ? false : true
>;
const lu: LUDecomposition = lup(matrixNumbers);
const orthogonal: QRDecomposition = configured.qr(numericMatrix);
const triangular: SchurDecomposition = schur(numericMatrix);
export const rowOrder: number[] = lu.p;
export const factors: MathCollection[] = [
  lu.L,
  lu.U,
  orthogonal.Q,
  orthogonal.R,
  triangular.U,
  triangular.T,
  configured.lup(numericMatrix).L,
  qr(matrixNumbers).R,
  configured.schur(matrixNumbers).T,
];

for (const roundValue of [ceil, floor, fix, round, create(all).round]) {
  const array: number[] = roundValue(6.28318, [2, 3]);
  const decimals: Matrix<number> = makeMatrix([2, 3]);
  const integerRounded: Matrix<number> = roundValue(6.28318, decimals);
  const decimalRounded: Matrix = roundValue(bignumber('6.28318'), decimals);
  void [array, integerRounded, decimalRounded];
}

export const sumNumbers: number = sum(2, 3);
export const sumAxisRow: number[] = create(all).sum(
  [
    [1, 2],
    [3, 4],
  ],
  bignumber(0)
);
export const sumAxisVector: number = sum([1, 2, 3], 0);
export const sumBigintRows: bigint[] = sum(
  [
    [1n, 2n],
    [3n, 4n],
  ],
  1
);
export const sumDecimalVector: BigNumber = sum([bignumber(1), bignumber(2)]);

const polar: PolarCoordinates = complex(3, 4).toPolar();
export const rectangular: Complex = complex(polar);
rectangular.re = 2;
const configuredComplex = create(all).complex(3, 4).clone();
configuredComplex.im = -2;
const constructedComplex = new Complex(1, 2);
constructedComplex.re = 3;
const polarComplex = Complex.fromPolar(polar);
polarComplex.im = 4;
export const configuredPolar: PolarCoordinates = create(all).complex(polar).toPolar();
export const meanDecimal: BigNumber = create(all).mean(bignumber(1), bignumber(2));
export const meanLength: Unit = create(all).mean([unit('2 cm'), unit('4 cm')]);
export const meanBigints: number = create(all).mean([1n, 2n], 0);
export const meanColumns: number[] = create(all).mean(
  [
    [1, 2],
    [3, 4],
  ],
  bignumber(0)
);

// A positive literal axis can only succeed for a matrix of rank two or higher.
export const meanMatrixRows: Matrix<number> = mean(numericMatrix, 1);
export const meanInlineMatrix: Matrix<MathScalarType> = mean(makeMatrix([[1, 2]]), 1);
export const meanSparseRows: Matrix<number> = configured.mean(
  configured.matrix(matrixNumbers, 'sparse'),
  1
);
export const meanUntypedSparseRows: Matrix<MathScalarType> = mean(
  sparse([
    [1, 2],
    [3, 4],
  ]),
  1
);
export const meanCube: Matrix<BigNumber> = mean(makeMatrix([[[bignumber(3)]]]), 2);

export function meanDynamicAxis(values: Matrix<number>, axis: number | BigNumber) {
  const result: number | Matrix<number> = mean(values, axis);
  const matrixOnly = result;
  type MatrixOnlyRejected = MustBeFalse<
    [typeof matrixOnly] extends [Matrix<number>] ? true : false
  >;
  const matrixOnlyRejected: MatrixOnlyRejected = false;
  void matrixOnlyRejected;
  const arrayResult = result;
  type ArrayResultRejected = MustBeFalse<
    [typeof arrayResult] extends [number[]] ? true : false
  >;
  const arrayResultRejected: ArrayResultRejected = false;
  void arrayResultRejected;
  void [matrixOnly, arrayResult];
  return result;
}

export function meanAxisUnion(values: Matrix<number>, axis: 0 | 1) {
  const result: number | Matrix<number> = configured.mean(values, axis);
  const matrixOnly = result;
  type MatrixOnlyRejected = MustBeFalse<
    [typeof matrixOnly] extends [Matrix<number>] ? true : false
  >;
  const matrixOnlyRejected: MatrixOnlyRejected = false;
  void matrixOnlyRejected;
  void matrixOnly;
  return result;
}

export const meanVectorOnZero: number | Matrix<number> = mean(makeMatrix([1, 2]), 0);
export const meanBigNumberAxis: number | Matrix<number> = mean(numericMatrix, bignumber(1));
export const meanBigNumberAxisMatrixOnly = mean(numericMatrix, bignumber(1));
export type MeanBigNumberAxisMatrixOnlyRejected = MustBeFalse<
  [typeof meanBigNumberAxisMatrixOnly] extends [Matrix<number>] ? true : false
>;

export const sumMatrixRows: Matrix<number> = sum(numericMatrix, 1);
export const sumSparseRows: Matrix<number> = configured.sum(
  configured.matrix(matrixNumbers, 'sparse'),
  1
);
export const sumUntypedSparseRows: Matrix<MathScalarType> = sum(
  sparse([
    [1, 2],
    [3, 4],
  ]),
  1
);
export const sumCube: Matrix<BigNumber> = sum(makeMatrix([[[bignumber(3)]]]), 2);

export function sumDynamicAxis(values: Matrix<number>, axis: number | BigNumber) {
  const result: number | Matrix<number> | undefined = sum(values, axis);
  const matrixOnly = result;
  type MatrixOnlyRejected = MustBeFalse<
    [typeof matrixOnly] extends [Matrix<number>] ? true : false
  >;
  const matrixOnlyRejected: MatrixOnlyRejected = false;
  void matrixOnlyRejected;
  const arrayResult = result;
  type ArrayResultRejected = MustBeFalse<
    [typeof arrayResult] extends [number[]] ? true : false
  >;
  const arrayResultRejected: ArrayResultRejected = false;
  void arrayResultRejected;
  void [matrixOnly, arrayResult];
  return result;
}

export const sumVectorOnZero: number | Matrix<number> | undefined = sum(makeMatrix([1, 2]), 0);
export const sumBigNumberAxisMatrixOnly = sum(numericMatrix, bignumber(1));
export type SumBigNumberAxisMatrixOnlyRejected = MustBeFalse<
  [typeof sumBigNumberAxisMatrixOnly] extends [Matrix<number>] ? true : false
>;

export const stdMatrixRows: Matrix<number> = std(numericMatrix, 1);
export const stdMatrixRowsBiased: Matrix<number> = configured.std(numericMatrix, 1, 'biased');
export const stdUntypedSparseRows: Matrix<MathScalarType> = std(
  sparse([
    [1, 2],
    [3, 4],
  ]),
  1
);
export const stdCube: Matrix<BigNumber> = std(makeMatrix([[[bignumber(3)]]]), 2, 'uncorrected');

export function stdDynamicAxis(values: Matrix<number>, axis: number | BigNumber) {
  const result: number | Matrix<number> = std(values, axis);
  const matrixOnly = result;
  type MatrixOnlyRejected = MustBeFalse<
    [typeof matrixOnly] extends [Matrix<number>] ? true : false
  >;
  const matrixOnlyRejected: MatrixOnlyRejected = false;
  void matrixOnlyRejected;
  void matrixOnly;
  return result;
}

export const varianceMatrixRows: Matrix<number> = variance(numericMatrix, 1);
export const varianceMatrixRowsUncorrected: Matrix<number> = configured.variance(
  numericMatrix,
  1,
  'uncorrected'
);
export const varianceCube: Matrix<BigNumber> = variance(makeMatrix([[[bignumber(3)]]]), 2);

export function varianceAxisUnion(values: Matrix<number>, axis: 0 | 1) {
  const result: number | Matrix<number> = configured.variance(values, axis, 'unbiased');
  const matrixOnly = result;
  type MatrixOnlyRejected = MustBeFalse<
    [typeof matrixOnly] extends [Matrix<number>] ? true : false
  >;
  const matrixOnlyRejected: MatrixOnlyRejected = false;
  void matrixOnlyRejected;
  void matrixOnly;
  return result;
}

export const maxMatrixRows: Matrix<number> = max(numericMatrix, 1);
export const minMatrixRows: Matrix<number> = configured.min(
  configured.matrix(matrixNumbers, 'sparse'),
  1
);
export const maxUntypedSparseRows: Matrix<MathScalarType> = max(
  sparse([
    [1, 2],
    [3, 4],
  ]),
  1
);
export const minCube: Matrix<BigNumber> = min(makeMatrix([[[bignumber(3)]]]), 2);
export const minArray3d: number | MathArray<number> = min([[[1, 2]], [[3, 4]]], 0);
const collectionInput: MathCollection = matrixNumbers;
export const maxCollectionAxis: MathScalarType | MathCollection = max(collectionInput, 0);

export function maxDynamicAxis(values: Matrix<number>, axis: number | BigNumber) {
  const result: number | Matrix<number> | undefined = max(values, axis);
  const matrixOnly = result;
  type MatrixOnlyRejected = MustBeFalse<
    [typeof matrixOnly] extends [Matrix<number>] ? true : false
  >;
  const matrixOnlyRejected: MatrixOnlyRejected = false;
  void matrixOnlyRejected;
  const arrayResult = result;
  type ArrayResultRejected = MustBeFalse<
    [typeof arrayResult] extends [number[]] ? true : false
  >;
  const arrayResultRejected: ArrayResultRejected = false;
  void arrayResultRejected;
  void [matrixOnly, arrayResult];
  return result;
}

export const minVectorOnZero: number | Matrix<number> | undefined = min(makeMatrix([1, 2]), 0);
export const maxBigNumberAxisMatrixOnly = max(numericMatrix, bignumber(1));
export type MaxBigNumberAxisMatrixOnlyRejected = MustBeFalse<
  [typeof maxBigNumberAxisMatrixOnly] extends [Matrix<number>] ? true : false
>;

export const numerator: bigint = num(fraction(-3, 4));
export const denominator: bigint = create(all).den(bignumber('-0.75'));
export const numeratorArray: MathArray<bigint> = create(all).num([[fraction(1, 2)]]);
export const denominatorMatrix: Matrix<bigint> = den(makeMatrix([fraction(3, 4)]));
export const chainedNumerator: bigint = chain(fraction(-2, 3)).num().done();
export const chainedDenominator: bigint = create(all).chain(bignumber('0.5')).den().done();
export const chainedNumerators: MathArray<bigint> = chain([[fraction(1, 2)]])
  .num()
  .done();
export const chainedDenominators: Matrix<bigint> = create(all)
  .chain(makeMatrix([fraction(3, 4)]))
  .den()
  .done();

export const quartile: number = quantileSeq(
  [
    [1, 2],
    [3, 4],
  ],
  0.75
);
export const quantileSteps: number[] = create(all).quantileSeq([1, 2, 3], 2);
export const decimalQuartile: BigNumber = quantileSeq([bignumber(1), bignumber(2)], 0.75);
export function variableQuantile(probability: number): number | number[] | undefined {
  return quantileSeq([1, 2, 3], probability);
}

export const mathValues: MathType[] = [
  1,
  2n,
  rational,
  bignumber('2'),
  unit('m'),
  [1, 2],
  numericMatrix,
];
export const textValue = '2';
export type TextValueRejected = MustBeFalse<[typeof textValue] extends [MathType] ? true : false>;
const entry: MatrixFromFunctionCallback<number> = ([i]) => i * i;
export const generatedVector: number[] = matrixFromFunction([3], entry);
export const generatedGrid: number[][] = create(all).matrixFromFunction([2, 3], entry);
export const storedGrid: Matrix = matrixFromFunction([2, 3], entry, 'dense');
export const rows: number[][] = matrixFromRows([1, 2], makeMatrix([3, 4]));
export const columns: number[][] = matrixFromColumns(
  makeMatrix([1, 2]),
  makeMatrix([3, 4]),
  [5, 6]
);
export const storedRows: Matrix = create(all).matrixFromRows(
  row(numericMatrix, 0),
  column(numericMatrix, 1)
);

export const matrixSubscript: Index = index(0, [1, 2]);
export const instanceSubscript: Index = create(all).index('property');
export function readIndex(candidate: unknown): Index | undefined {
  return isIndex(candidate) ? candidate : undefined;
}

export const addedNumberMatrix: Matrix<number> = add(numericMatrix, numericMatrix);
export const subtractedNumberMatrix: Matrix<number> = subtract(numericMatrix, numericMatrix);
export const configuredMatrixSum: Matrix<number> = create(all).add(numericMatrix, numericMatrix);
export const configuredMatrixDifference: Matrix<number> = create(all).subtract(
  numericMatrix,
  numericMatrix
);

export const firstDifferences: number[] = diff([1, 2, 4]);
export const columnDifferences: number[][] = create(all).diff(
  [
    [1, 2],
    [4, 8],
  ],
  bignumber(1)
);
export const matrixDifferences: Matrix<number> = diff(numericMatrix, 0);

export const configuredRotation: MathCollection = configured.rotationMatrix();
export const axisRotation: MathArray = rotationMatrix(1, [0, 0, 1]);
export const sparseRotation: Matrix = configured.rotationMatrix(configured.pi, [0, 0, 1], 'sparse');

// Precision collections round a scalar at each precision. They cannot round another collection.
export const roundedAtPrecisions: number[] = round(3.82, [1, 2]);
configured.ceil([3.21, 3.82], 1);

const grid = [
  [1, 2],
  [3, 4],
];
export const vectorProduct: number[] = configured.multiply([2, 3], grid);
export const gridProduct: number[][] = configured.multiply(grid, grid);
export const boxedProduct = configured.multiply(makeMatrix([2, 3]), grid).toArray();

export const angle: number = configured.atan2(3, -3);
export const decimalExponential: BigNumber = configured.exp(bignumber(1));
export const integerBernoulli: Fraction = configured.bernoulli(12n);
export const fractionBernoulli: Fraction = configured.bernoulli(fraction(12));
export const decimalBernoulli: BigNumber = configured.bernoulli(bignumber(12));

export const dynamicStringProduct = (text: string): number => multiply(2, text);
export const overflowProduct: number = multiply(2, '1e309');
export const whitespaceProduct: number = configured.multiply(2, '  ');
export const decimalProduct = multiply(bignumber(2), bignumber(3)).toString();
export const floatProduct: Float64Array = multiply(new Float64Array([1]), 2);
export const variadicProduct: number = multiply(2, 3, 4);
