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
import {
  namedHasNumericValue,
  namedIsBounded,
  namedIsFinite,
  namedIsNumeric,
} from '../dispatch/compat-numeric-predicates.js';
import { compatFreqz, compatZpk2tf } from '../dispatch/compat-signal-factories.js';
import type { CompatNodeClone } from '../types/expression-types.js';
import { withCompatArity } from '../instance/constructors-without-new.js';
import { withNamedTypedErrors } from '../errors/error-mapping.js';

export {
  factory_acot as acot,
  factory_cbrt as cbrt,
  factory_cot as cot,
  factory_csc as csc,
  factory_cube as cube,
  factory_expm1 as expm1,
  factory_sec as sec,
  factory_square as square,
  factory_tanh as tanh,
} from '@danielsimonjr/mathts-functions/internal/factories';

export {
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
  compareNatural,
  concat,
  corr,
  coth,
  cross,
  csch,
  ctranspose,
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
  fft,
  filter,
  fix,
  forEach,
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
  squeeze,
  stirlingS2,
  subtractScalar,
  sylvester,
  trace,
  unaryMinus,
  unaryPlus,
  xor,
} from '@danielsimonjr/mathts-functions';

/** MathJS arity over the native `apply` function. */
const namedApply: typeof native.apply = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ withNamedTypedErrors(native.apply)
);

/** MathJS arity over the native `clone` function. */
const namedClone: CompatNodeClone = /* #__PURE__ */ withCompatArity(native.clone);

const namedCount: typeof native.count = /* #__PURE__ */ withNamedTypedErrors(native.count);

/** MathJS arity over the native `freqz` function. */
const namedFreqz: typeof native.freqz = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ withNamedTypedErrors(compatFreqz)
);

/** MathJS arity over the native `getMatrixDataType` function. */
const namedGetMatrixDataType: typeof native.getMatrixDataType = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ withNamedTypedErrors(native.getMatrixDataType)
);

/** MathJS arity over the native `isNaN` function. */
const namedIsNaN: typeof native.isNaN = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ withNamedTypedErrors(native.isNaN)
);

/** MathJS arity over the native `kldivergence` function. */
const namedKldivergence: typeof native.kldivergence = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ withNamedTypedErrors(native.kldivergence)
);

/** MathJS arity over the native `splitUnit` function. */
const namedSplitUnit: typeof native.splitUnit = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ withNamedTypedErrors(native.splitUnit)
);

/** MathJS arity over the native `typeOf` function. */
const namedTypeOf: typeof native.typeOf = /* #__PURE__ */ withCompatArity(native.typeOf);

export {
  namedApply as apply,
  namedClone as clone,
  namedCount as count,
  namedFreqz as freqz,
  namedGetMatrixDataType as getMatrixDataType,
  namedHasNumericValue as hasNumericValue,
  namedIsBounded as isBounded,
  namedIsFinite as isFinite,
  namedIsNaN as isNaN,
  namedIsNumeric as isNumeric,
  namedKldivergence as kldivergence,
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
} from '../complex/named-complex-trig.js';

export { namedCompatNthRoots as nthRoots } from '../complex/complex-results.js';

export { compatPartitionSelect as partitionSelect } from '../matrix/compat-partition-select.js';
