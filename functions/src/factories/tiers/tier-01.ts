import {
  type CoreComplex,
  type CoreBigNumber,
  CoreFraction,
  type BridgeMatrix,
  registerUnaryDispatch,
  elementwiseUnaryDispatch,
  arithmeticFactories,
  createBitNot,
  factoryScope,
  createArg,
  createEqualScalar,
  createConj,
  createIm,
  createRe,
  createNot,
  createFilter,
  createForEach,
  createGetMatrixDataType,
  createMap,
  createSqueeze,
  createLgamma,
  createPickRandom,
  createRandom,
  createErf,
  createFormat,
  createPrint,
  createAcoth,
  createAcsch,
  createAsech,
  createCoth,
  createCsch,
  createSech,
  createToBest,
  createClone,
  createIsBounded,
  createIsNumeric,
  createIsPositive,
  createIsPrime,
  createExp,
  createLog10,
  createLog2,
  createAcos,
  createAcosh,
  createAcot,
  createAcsc,
  createAsec,
  createAsin,
  createAsinh,
  createAtan,
  createAtanh,
  createCos,
  createCosh,
  createCot,
  createCsc,
  createSec,
  createSin,
  createSinh,
  createTan,
  createTanh,
  typedCombinations,
  typedCombinationsWithRep,
} from '../dependencies.js';

type ScalarValue = number | CoreComplex | CoreBigNumber | CoreFraction;
type FactoryCallable<Factory extends (...args: never[]) => unknown, Call> = Omit<
  ReturnType<Factory>,
  never
> &
  Call;

interface MatrixSliceCall {
  <T>(value: readonly (readonly T[])[], index: number): T[][];
  (value: BridgeMatrix, index: number): BridgeMatrix;
  (value: unknown, index: number): unknown[] | BridgeMatrix;
}

interface MatrixFromVectorsCall {
  <T>(...vectors: readonly (readonly T[])[]): T[][];
  (...vectors: (readonly unknown[] | BridgeMatrix)[]): unknown[][] | BridgeMatrix;
}

interface SpectralResult<Container> {
  values: Container;
  eigenvectors?: { value: ScalarValue; vector: Container }[];
}

// ---------------------------------------------------------------------------
// Tier 1: activate factories
// ---------------------------------------------------------------------------

// The host supplies the optional WASM tier for both standalone domains.
registerUnaryDispatch(elementwiseUnaryDispatch);

// arithmetic (non-conflicting)
export const addScalar = arithmeticFactories.addScalar;
export const multiplyScalar = arithmeticFactories.multiplyScalar;
export const subtractScalar = arithmeticFactories.subtractScalar;

// bitwise (activated factory — superseded by typed/bitwise; kept internal for factoryScope wiring)
const bitNot = createBitNot(factoryScope as Parameters<typeof createBitNot>[0]);

// complex (activated factories — superseded by typed/complex; kept internal for factoryScope wiring)
const arg = createArg(factoryScope as Parameters<typeof createArg>[0]);
function activate<D, T>(creator: ((deps: D) => T) & { fn: string }): T {
  const value = creator(factoryScope as D);
  factoryScope[creator.fn] = value;
  return value;
}

activate(createEqualScalar);
const conj = activate(createConj);
const im = activate(createIm);
const re = activate(createRe);

// logical (activated factory — superseded by typed/logical; kept internal for factoryScope wiring)
const not = createNot(factoryScope as Parameters<typeof createNot>[0]);

// matrix
export const filter = createFilter(factoryScope as Parameters<typeof createFilter>[0]);
export const flatten = arithmeticFactories.flatten;
export const forEach = createForEach(factoryScope as Parameters<typeof createForEach>[0]);
export const getMatrixDataType = createGetMatrixDataType(
  factoryScope as Parameters<typeof createGetMatrixDataType>[0]
);
export const map = createMap(factoryScope as Parameters<typeof createMap>[0]);
export const size = arithmeticFactories.size;
export const squeeze = createSqueeze(factoryScope as Parameters<typeof createSqueeze>[0]);

// lgamma superseded by typed/special/error-beta-gamma.ts (WASM-backed); kept internal for factoryScope wiring
const lgamma = createLgamma(factoryScope as Parameters<typeof createLgamma>[0]);
const pickRandom = createPickRandom(factoryScope as Parameters<typeof createPickRandom>[0]);
const random = createRandom(factoryScope as Parameters<typeof createRandom>[0]);

// special
export const erf = createErf(factoryScope as Parameters<typeof createErf>[0]);

// string (activated factories — superseded by typed/string; kept internal for factoryScope wiring)
const format = createFormat(factoryScope as Parameters<typeof createFormat>[0]);
const print = createPrint(factoryScope as Parameters<typeof createPrint>[0]);

// trigonometry (non-conflicting)
export const acoth = createAcoth(factoryScope as Parameters<typeof createAcoth>[0]);
export const acsch = createAcsch(factoryScope as Parameters<typeof createAcsch>[0]);
export const asech = createAsech(factoryScope as Parameters<typeof createAsech>[0]);
export const coth = createCoth(factoryScope as Parameters<typeof createCoth>[0]);
export const csch = createCsch(factoryScope as Parameters<typeof createCsch>[0]);
export const sech = createSech(factoryScope as Parameters<typeof createSech>[0]);

// unit
export const toBest = createToBest(factoryScope as Parameters<typeof createToBest>[0]);

// utils
export const clone = createClone(factoryScope as Parameters<typeof createClone>[0]);
export const isBounded = createIsBounded(factoryScope as Parameters<typeof createIsBounded>[0]);
export const isNaN = arithmeticFactories.isNaN;
export const isNegative = arithmeticFactories.isNegative;
export const isNumeric = createIsNumeric(factoryScope as Parameters<typeof createIsNumeric>[0]);
export const isPositive = createIsPositive(factoryScope as Parameters<typeof createIsPositive>[0]);
// The public `isPrime` adds exact rows to this factory (typed/exact/counting.ts, #1860).
const isPrimeFactory = createIsPrime(factoryScope as Parameters<typeof createIsPrime>[0]);
export const numeric = arithmeticFactories.numeric as {
  (value: unknown, outputType?: 'number'): number;
  (value: unknown, outputType: 'bigint'): bigint;
  (value: unknown, outputType: 'BigNumber'): CoreBigNumber;
  (value: unknown, outputType: 'Fraction'): CoreFraction;
  (value: unknown, outputType: string): number | bigint | CoreBigNumber | CoreFraction;
};
export const typeOf = arithmeticFactories.typeOf;

// ---------------------------------------------------------------------------
// Tier 1: factory_ versions of conflicting names
// ---------------------------------------------------------------------------

export const factory_abs = arithmeticFactories.abs;
export const factory_cube = arithmeticFactories.cube;
export const factory_exp = createExp(factoryScope as Parameters<typeof createExp>[0]);
export const factory_expm1 = arithmeticFactories.expm1;
export const factory_log10 = createLog10(factoryScope as Parameters<typeof createLog10>[0]);
export const factory_log2 = createLog2(factoryScope as Parameters<typeof createLog2>[0]);
export const factory_sign = arithmeticFactories.sign;
export const factory_sqrt = arithmeticFactories.sqrt;
export const factory_square = arithmeticFactories.square;
export const factory_unaryMinus = arithmeticFactories.unaryMinus;
export const factory_acos = createAcos(factoryScope as Parameters<typeof createAcos>[0]);
export const factory_acosh = createAcosh(factoryScope as Parameters<typeof createAcosh>[0]);
export const factory_acot = createAcot(factoryScope as Parameters<typeof createAcot>[0]);
export const factory_acsc = createAcsc(factoryScope as Parameters<typeof createAcsc>[0]);
export const factory_asec = createAsec(factoryScope as Parameters<typeof createAsec>[0]);
export const factory_asin = createAsin(factoryScope as Parameters<typeof createAsin>[0]);
export const factory_asinh = createAsinh(factoryScope as Parameters<typeof createAsinh>[0]);
export const factory_atan = createAtan(factoryScope as Parameters<typeof createAtan>[0]);
export const factory_atanh = createAtanh(factoryScope as Parameters<typeof createAtanh>[0]);
export const factory_cos = createCos(factoryScope as Parameters<typeof createCos>[0]);
export const factory_cosh = createCosh(factoryScope as Parameters<typeof createCosh>[0]);
export const factory_cot = createCot(factoryScope as Parameters<typeof createCot>[0]);
export const factory_csc = createCsc(factoryScope as Parameters<typeof createCsc>[0]);
export const factory_sec = createSec(factoryScope as Parameters<typeof createSec>[0]);
export const factory_sin = createSin(factoryScope as Parameters<typeof createSin>[0]);
export const factory_sinh = createSinh(factoryScope as Parameters<typeof createSinh>[0]);
export const factory_tan = createTan(factoryScope as Parameters<typeof createTan>[0]);
export const factory_tanh = createTanh(factoryScope as Parameters<typeof createTanh>[0]);

// ---------------------------------------------------------------------------
// Inject tier 1 results into scope so tier 2 factories can resolve their deps
// ---------------------------------------------------------------------------

factoryScope.acos = factory_acos;
factoryScope.acosh = factory_acosh;
factoryScope.acot = factory_acot;
factoryScope.acsc = factory_acsc;
factoryScope.arg = arg;
factoryScope.asec = factory_asec;
factoryScope.asin = factory_asin;
factoryScope.asinh = factory_asinh;
factoryScope.atan = factory_atan;
factoryScope.atanh = factory_atanh;
factoryScope.bitNot = bitNot;
factoryScope.clone = clone;
factoryScope.combinations = typedCombinations;
factoryScope.combinationsWithRep = typedCombinationsWithRep;
factoryScope.cos = factory_cos;
factoryScope.cosh = factory_cosh;
factoryScope.cot = factory_cot;
factoryScope.csc = factory_csc;
factoryScope.erf = erf;
factoryScope.exp = factory_exp;
factoryScope.format = format;
factoryScope.isBounded = isBounded;
factoryScope.isNumeric = isNumeric;
factoryScope.isPositive = isPositive;
factoryScope.isPrime = isPrimeFactory;
factoryScope.lgamma = lgamma;
factoryScope.log2 = factory_log2;
factoryScope.log10 = factory_log10;
factoryScope.map = map;
factoryScope.not = not;
factoryScope.print = print;
factoryScope.sec = factory_sec;
factoryScope.sin = factory_sin;
factoryScope.sinh = factory_sinh;
factoryScope.tan = factory_tan;
factoryScope.tanh = factory_tanh;
factoryScope.getMatrixDataType = getMatrixDataType;
factoryScope.random = random;
factoryScope.pickRandom = pickRandom;
factoryScope.toBest = toBest;
factoryScope.acoth = acoth;
factoryScope.acsch = acsch;
factoryScope.asech = asech;
factoryScope.coth = coth;
factoryScope.csch = csch;
factoryScope.sech = sech;

export {
  type FactoryCallable,
  type MatrixFromVectorsCall,
  activate,
  type ScalarValue,
  type MatrixSliceCall,
  type SpectralResult,
  isPrimeFactory,
  arg,
  conj,
  im,
  re,
};
