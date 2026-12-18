/**
 * The native decimal helpers of core: the exact bigint integer square root and the
 * kernels that give the BigNumber power and trigonometric functions the digits of
 * decimal.js 10 (mathjs 15.3.0). They are exposed through the
 * `@danielsimonjr/mathts-core/internal` subpath only.
 * @module @danielsimonjr/mathts-core/decimal
 */
export { integerSqrt } from './integer-sqrt.js';
export { nativeDecimalPow } from './native-pow.js';
export {
  NATIVE_CIRCULAR_TRIG_MAX_PRECISION,
  NATIVE_HYPERBOLIC_TRIG_MAX_PRECISION,
  NATIVE_INVERSE_TRIG_MAX_PRECISION,
  nativeForwardCircularTrig,
  nativeForwardHyperbolicTrig,
  nativeInverseTrig,
} from './native-trig.js';
export type {
  NativeForwardCircularTrigName,
  NativeForwardHyperbolicTrigName,
  NativeInverseTrigName,
} from './native-trig.js';
