/** Bind the shared dispatcher once to this copy of core's numeric classes. */
import { createTypedIntegration } from '@danielsimonjr/mathts-typed-function/internal';
import { Complex, isComplex } from './types/complex/complex.js';
import { Fraction, isFraction } from './types/fraction/fraction.js';
import { BigNumber, isBigNumber } from './types/bignumber/bignumber.js';
import { isDual } from './types/dual/dual.js';
import { digits } from './numeric/number.js';

export { isComplex, isFraction, isBigNumber };
export {
  isNumber,
  isBoolean,
  isString,
  isBigInt,
  isArray,
  isFunction,
  isObject,
  isNull,
  isUndefined,
  isFloat64Array,
  isFloat32Array,
  isInt32Array,
  isUint32Array,
} from '@danielsimonjr/mathts-typed-function';
export {
  typed,
  create,
  TypeRegistry,
  isUint8Array,
  isMatrix,
  isDenseMatrix,
  isSparseMatrix,
  isUnit,
  initTypedWasm,
  isTypedWasmAvailable,
  type TypedFunction,
  type TypedInstance,
  type TypeDef,
  type ConversionDef,
  type SignatureRecord,
  type SignatureFunction,
  type ReferTo,
  type ReferToSelf,
} from '@danielsimonjr/mathts-typed-function/internal';

/** Default dispatch, isolated instance factory and conversions for the core entry points. */
const {
  mathTyped,
  createMathTSTyped,
  createTypedFunction,
  MATHTS_TYPES,
  MATHTS_CONVERSIONS,
  registerNativeTypes,
} = createTypedIntegration<Complex, Fraction, BigNumber>({
  Complex,
  Fraction,
  BigNumber,
  isComplex,
  isFraction,
  isBigNumber,
  isDual,
  digits,
});

export {
  mathTyped,
  createMathTSTyped,
  createTypedFunction,
  MATHTS_TYPES,
  MATHTS_CONVERSIONS,
  registerNativeTypes,
};
