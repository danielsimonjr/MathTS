/**
 * The mathematical functions of `@danielsimonjr/mathts-functions`, re-exported
 * from the compat root.
 *
 * This list lived inside `src/index.ts`, several names per line: parallel parity
 * PRs that each added a function kept rewriting the same lines and conflicting.
 * One name per line in sorted order (by the exported name, case-insensitive)
 * means two PRs that add different names touch different lines and merge
 * cleanly. Add a new function by inserting its line in sorted position; keep
 * the factory alias (`factory_x as x`) when the functions package names it with
 * the `factory_` prefix. The surface is pinned by `tools/test/export-lock.json`
 * and the packed-consumer checks, so a name dropped here fails CI.
 */
import * as native from '@danielsimonjr/mathts-functions';
import { compatZpk2tf } from './compat-signal-factories.js';
import { withMathjsArity } from './constructors-without-new.js';
import { withNamedTypedErrors } from './error-mapping.js';
import { sharedKernelFunction } from './mathjs-shared-kernel.js';

export {
  factory_acot as acot,
  addScalar,
  and,
  bellNumbers,
  bigint,
  bitAnd,
  bitNot,
  bitOr,
  bitXor,
  boolean,
  catalan,
  factory_cbrt as cbrt,
  compareNatural,
  concat,
  corr,
  factory_cot as cot,
  coth,
  cross,
  factory_csc as csc,
  csch,
  ctranspose,
  factory_cube as cube,
  cumsum,
  diag,
  diff,
  divideScalar,
  dot,
  dotDivide,
  dotMultiply,
  dotPow,
  erf,
  expm,
  factory_expm1 as expm1,
  fft,
  filter,
  fix,
  forEach,
  Help,
  hypot,
  ifft,
  isInteger,
  isNegative,
  isPositive,
  isPrime,
  isZero,
  kron,
  leftShift,
  log10,
  log1p,
  log2,
  lyap,
  mad,
  map,
  mapSlices,
  matrixFromFunction,
  median,
  mod,
  mode,
  multiplyScalar,
  norm,
  nthRoot,
  number,
  numeric,
  or,
  polynomialRoot,
  prod,
  qr,
  resize,
  rightArithShift,
  rightLogShift,
  rotate,
  rotationMatrix,
  schur,
  factory_sec as sec,
  sech,
  setCartesian,
  setDifference,
  setDistinct,
  setIntersect,
  setIsSubset,
  setMultiplicity,
  setPowerset,
  setSize,
  setSymDifference,
  sign,
  solveODE,
  sort,
  factory_square as square,
  squeeze,
  stirlingS2,
  subtractScalar,
  sylvester,
  factory_tanh as tanh,
  trace,
  unaryMinus,
  unaryPlus,
  xor,
} from '@danielsimonjr/mathts-functions';

/** MathJS arity over the native `apply` function. */
const namedApply: typeof native.apply = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(native.apply)
);

const namedBernoulli: typeof native.bernoulli = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(native.bernoulli)
);

/** MathJS arity over the native `clone` function. */
const namedClone: typeof native.clone = /* #__PURE__ */ withMathjsArity(native.clone);

const namedComposition: typeof native.composition = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(native.composition)
);

const namedCount: typeof native.count = /* #__PURE__ */ withNamedTypedErrors(native.count);

/** MathJS arity over the native `freqz` function. */
const namedFreqz: typeof native.freqz = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(native.freqz)
);

/** MathJS arity over the native `getMatrixDataType` function. */
const namedGetMatrixDataType: typeof native.getMatrixDataType = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(native.getMatrixDataType)
);

/** MathJS arity over the native `hasNumericValue` function. */
const namedHasNumericValue: typeof native.hasNumericValue = /* #__PURE__ */ withMathjsArity(
  native.hasNumericValue
);

/** MathJS arity over the native `isBounded` function. */
const namedIsBounded: typeof native.isBounded = /* #__PURE__ */ withMathjsArity(native.isBounded);

/** MathJS arity over the native `isFinite` function. */
const namedIsFinite: typeof native.isFinite = /* #__PURE__ */ withMathjsArity(native.isFinite);

/** MathJS arity over the native `isNaN` function. */
const namedIsNaN: typeof native.isNaN = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(native.isNaN)
);

/** MathJS arity over the native `isNumeric` function. */
const namedIsNumeric: typeof native.isNumeric = /* #__PURE__ */ withMathjsArity(native.isNumeric);

/** MathJS arity over the native `kldivergence` function. */
const namedKldivergence: typeof native.kldivergence = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(native.kldivergence)
);

/** MathJS arity over the native `not` function. */
const namedNot: typeof native.not = /* #__PURE__ */ withMathjsArity(native.not);

/** MathJS arity over the native `nullish` function. */
const namedNullish: typeof native.nullish = /* #__PURE__ */ withMathjsArity(native.nullish);

/** MathJS arity over the native `quantileSeq` function. */
const namedQuantileSeq: typeof native.quantileSeq = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(native.quantileSeq, sharedKernelFunction)
);

/** MathJS arity over the native `splitUnit` function. */
const namedSplitUnit: typeof native.splitUnit = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(native.splitUnit)
);

/** MathJS arity over the native `typeOf` function. */
const namedTypeOf: typeof native.typeOf = /* #__PURE__ */ withMathjsArity(native.typeOf);

export {
  namedApply as apply,
  namedBernoulli as bernoulli,
  namedClone as clone,
  namedComposition as composition,
  namedCount as count,
  namedFreqz as freqz,
  namedGetMatrixDataType as getMatrixDataType,
  namedHasNumericValue as hasNumericValue,
  namedIsBounded as isBounded,
  namedIsFinite as isFinite,
  namedIsNaN as isNaN,
  namedIsNumeric as isNumeric,
  namedKldivergence as kldivergence,
  namedNot as not,
  namedNullish as nullish,
  namedQuantileSeq as quantileSeq,
  namedSplitUnit as splitUnit,
  namedTypeOf as typeOf,
};

const namedZpk2tf: typeof compatZpk2tf = /* #__PURE__ */ withNamedTypedErrors(compatZpk2tf);
export { namedZpk2tf as zpk2tf };

export {
  namedCompatAcoth as acoth,
  namedCompatAcsc as acsc,
  namedCompatAsec as asec,
  namedCompatAtanh as atanh,
  namedCompatSinh as sinh,
  namedCompatCosh as cosh,
  namedCompatAsinh as asinh,
  namedCompatAcosh as acosh,
  namedCompatAsech as asech,
  namedCompatAcsch as acsch,
} from './named-complex-trig.js';

export { namedCompatNthRoots as nthRoots } from './complex-results.js';

export { compatPartitionSelect as partitionSelect } from './compat-partition-select.js';
