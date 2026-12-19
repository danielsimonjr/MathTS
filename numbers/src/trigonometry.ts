import { BigNumber } from '@danielsimonjr/mathts-core';
import {
  nativeForwardCircularTrig,
  nativeForwardHyperbolicTrig,
  nativeInverseTrig,
  type NativeForwardCircularTrigName,
  type NativeForwardHyperbolicTrigName,
  type NativeInverseTrigName,
} from '@danielsimonjr/mathts-core/internal';
import { guarded, precisionLimit } from './context.js';

/** Direct unary methods supported by the decimal kernels. */
export type TrigMethod =
  NativeForwardCircularTrigName | NativeForwardHyperbolicTrigName | NativeInverseTrigName;

/** Evaluate a decimal trig function at the requested significant precision. */
export function decimalTrig(
  method: TrigMethod,
  text: string,
  precision: number,
  rounding: number
): string {
  const circular = method === 'sin' || method === 'cos' || method === 'tan';
  const hyperbolic = method === 'sinh' || method === 'cosh' || method === 'tanh';
  const x = BigNumber.from(text);
  if (x.isNaN()) return 'NaN';
  if (x.isZero() && text.startsWith('-') && !['cos', 'cosh', 'acos', 'acosh'].includes(method))
    return '-0';
  if (
    ((method === 'asin' && x.abs().eq(1)) || (method === 'acos' && x.isZero())) &&
    precision > 1021
  )
    precisionLimit();
  if (method === 'acos' && x.eq(-1) && precision > 1025) precisionLimit();
  if (method === 'asin' && x.eq(-1))
    return '-' + guarded(precision, rounding, () => x.abs().asin());
  if (method === 'atan' && x.isNegative() && (x.isInfinite() || x.abs().eq(1)) && precision <= 1021)
    return '-' + guarded(precision, rounding, () => x.abs().atan());
  const sd = x.significantDigits();
  if (
    circular &&
    x.isFinite() &&
    !x.isZero() &&
    precision + Math.max(x.e, sd) + (method === 'tan' ? 17 : 7) > 1025
  )
    precisionLimit();

  const fast = circular
    ? nativeForwardCircularTrig(method, text, precision, rounding)
    : hyperbolic
      ? nativeForwardHyperbolicTrig(method, text, precision, rounding)
      : nativeInverseTrig(method, text, precision, rounding);
  if (fast !== undefined) return fast;
  // The logarithm in atanh runs with four extra digits. Its argument is
  // (1+x)/(1-x). The logarithm needs the ln(10) table outside [0.7, 1.4).
  if (
    method === 'atanh' &&
    precision + 16 > 1025 &&
    x.abs().lt(1) &&
    (x.multiply(6).gte(1) || x.multiply(17).lt(-3))
  )
    precisionLimit();
  // The two truncated hyperbolic terms coincide with x and 1 for tiny inputs.
  if (method === 'tanh' && 2 * (x.e + 1) <= -precision - 7)
    return guarded(precision, rounding, () => x);
  // Below one unit in the last place only the direction of the correction matters.
  // A small signed digit avoids constructing a scale proportional to the input exponent.
  if (
    x.isFinite() &&
    !x.isZero() &&
    2 * (x.e + 1) <= -Math.max(precision, sd) &&
    method !== 'acos' &&
    method !== 'acosh' &&
    method !== 'tanh' &&
    !(method === 'asinh' && Math.abs(x.e) < 1200)
  ) {
    const center = method === 'cos' || method === 'cosh' ? BigNumber.from(1) : x;
    const shrink =
      method === 'cos' ||
      method === 'sin' ||
      method === 'atan' ||
      (method === 'asinh' && !(x.isNegative() && -x.e >= precision + 5));
    const direction = shrink !== center.isNegative() ? '-' : '';
    const digits = Math.max(precision, sd);
    return guarded(
      precision,
      rounding,
      () => center.add(BigNumber.from(direction + '1e' + (center.e - digits - 3))),
      digits - precision + 8
    );
  }
  // Truncating sqrt(1+x²) biases the logarithm downward for small negative x.
  const cancellation =
    method === 'asinh' && x.isFinite() ? Math.min(2500, 2 * Math.max(Math.abs(x.e), sd) + 6) : 0;
  return guarded(
    precision,
    rounding,
    () => {
      if (method === 'asinh' && x.isFinite() && !x.isZero() && cancellation < 2500) {
        const work = precision + cancellation;
        const root = x.multiply(x).add(1).sqrt().roundToPrecision(work, 'down');
        const argument = root.add(x).roundToPrecision(work, 'down');
        if (precision + 12 > 1025 && (argument.lt(0.7) || argument.gte(1.4))) precisionLimit();
        return argument.ln();
      }
      if (method === 'acosh' && precision + 12 > 1025 && x.isFinite() && x.gt(1)) {
        const argument = x.multiply(x).subtract(1).sqrt().add(x);
        if (argument.gte(1.4)) precisionLimit();
        return argument.ln();
      }
      if (method === 'tan' && x.isFinite() && !x.isZero()) {
        const sine = x
          .sin()
          .abs()
          .roundToPrecision(precision + 10, 'down');
        const cosine = BigNumber.from(1)
          .subtract(sine.multiply(sine).roundToPrecision(precision + 10, 'down'))
          .sqrt()
          .roundToPrecision(precision + 10, 'down');
        const tangent = sine.divide(cosine);
        return x.tan().isNegative() ? tangent.negate() : tangent;
      }
      // At a sine extremum the reduced series can reach unity at working
      // precision. The final directed rounding still sees a discarded digit.
      if (method === 'sin' && x.isFinite() && x.e >= 0 && !x.isZero()) {
        const value = x.sin();
        const work = precision + Math.max(x.e, sd) + 7;
        const delta = BigNumber.from(1).subtract(value.abs());
        if (delta.isZero() || delta.e < -work) {
          const outward = BigNumber.from(1).add(BigNumber.from('1e-' + (work + 1)));
          return value.isNegative() ? outward.negate() : outward;
        }
        return value;
      }
      return x[method]();
    },
    32 + 2 * cancellation + (circular && x.isFinite() ? Math.max(0, x.e, sd) : 0)
  );
}
