import { BigNumber, isBigNumber } from '@danielsimonjr/mathts-core';

interface DecimalConstructor {
  new (input: number | bigint | BigNumber): BigNumber;
  precision: number;
  config(options: { precision: number }): unknown;
}

/** Keep the receiver's decimal subclass, including a constructor from a second copy. */
export function decimalConstructor(value: BigNumber): DecimalConstructor {
  const ctor = value.constructor;
  if (isDecimalConstructor(ctor)) return ctor;
  throw new TypeError('Expected a decimal constructor');
}

function isDecimalConstructor(ctor: unknown): ctor is DecimalConstructor {
  return (
    typeof ctor === 'function' &&
    'precision' in ctor &&
    typeof ctor.precision === 'number' &&
    'config' in ctor &&
    typeof ctor.config === 'function'
  );
}

/** Use native truncating remainder for MathTS values, independent of a receiver override. */
export function truncatedModBigNumber(x: BigNumber, y: BigNumber): BigNumber {
  return isBigNumber(x) && isBigNumber(y) ? BigNumber.prototype.mod.call(x, y) : x.mod(y);
}

/**
 * The remainder of `x / y` with the sign of `y` (the `mod` of mathjs), exact at any precision.
 * A divisor of zero returns `x`. A NaN or an infinite operand gives NaN, as the mathjs formula
 * `x - y * floor(x / y)` does.
 *
 * `BigNumber.mod` is exact and takes the sign of `x`. The floored result adds `y` when the signs
 * differ. `x - y * floor(x / y)` would round the product to the precision (#1118).
 */
export function flooredModBigNumber(x: BigNumber, y: BigNumber): BigNumber {
  if (y.isZero()) return x;
  // `BigNumber.mod` returns `x` for an infinite `y`, and the sum below would then add the
  // infinite `y` to a negative `x`.
  if (!x.isFinite() || !y.isFinite()) return new (decimalConstructor(x))(NaN);
  const remainder = truncatedModBigNumber(x, y);
  if (remainder.isZero() || remainder.isNegative() === y.isNegative()) return remainder;
  // |remainder + y| < |y|, but the sum can have more digits than the precision, so the add runs
  // with no precision limit.
  if (isBigNumber(x) && isBigNumber(remainder) && isBigNumber(y)) {
    const result = withUnlimitedPrecision(BigNumber, () =>
      BigNumber.prototype.add.call(remainder, y)
    );
    return restoreNativeConstructor(x, result);
  }
  return withUnlimitedPrecision(decimalConstructor(x), () => remainder.add(y));
}

/** Reconstruct native subclass results after bypassing public Decimal methods. */
function restoreNativeConstructor(value: BigNumber, result: BigNumber): BigNumber {
  const Constructor = decimalConstructor(value);
  return Constructor === BigNumber ? result : new Constructor(result);
}

/** Runs `compute` with the BigNumber class set to no precision limit, then restores the limit. */
function withUnlimitedPrecision<T>(
  BigNumber: { precision: number; config(options: { precision: number }): unknown },
  compute: () => T
): T {
  const precision = BigNumber.precision;
  BigNumber.config({ precision: Infinity });
  try {
    return compute();
  } finally {
    BigNumber.config({ precision });
  }
}

/**
 * The remainder of `x / y` with the sign of `y`, as the mathjs formula `x - y * floor(x / y)`
 * gives it: the floor of the quotient snaps to the nearest integer within the configured
 * tolerance (`floorOf`). So `mod(2.9999999999999999999999, 1)` is -1e-22, and the exact
 * remainder 0.9999999999999999999999 is not the result. This is the rule of the number kernel
 * (`modWithFloor`), so a BigNumber and a number agree.
 *
 * - Two integers, a zero divisor and a non-finite operand take `flooredModBigNumber`, as the
 *   number kernel takes `%` for two integers. The exact remainder of two integers is not changed
 *   by a snap (mathjs gives `mod(1700006399999, 86400000)` as -1; the exact value is 86399999).
 * - A quotient whose snapped floor equals its plain floor keeps the exact remainder, so a
 *   product that is wider than the precision does not round (#1118).
 * - A quotient that snaps one above its floor gives `x - y * snapped`, computed with no
 *   precision limit, so the result is exact for the snapped integer.
 *
 * @param a - Dividend.
 * @param b - Divisor.
 * @param floorOf - The floor of the BigNumber path, with the snap to the configured tolerance.
 * @returns The remainder of `x` divided by `y`, with the sign of `y`.
 */
export function flooredModSnappedBigNumber(
  a: BigNumber,
  b: BigNumber,
  floorOf: (quotient: BigNumber) => BigNumber
): BigNumber {
  const remainder = flooredModBigNumber(a, b);
  if (b.isZero() || !a.isFinite() || !b.isFinite() || remainder.isZero()) return remainder;
  if (a.isInteger() && b.isInteger()) return remainder;
  const quotient = a.div(b);
  const snapped = floorOf(quotient);
  if (snapped.equals(quotient.floor())) return remainder;
  if (isBigNumber(a) && isBigNumber(b) && isBigNumber(snapped)) {
    const result = withUnlimitedPrecision(BigNumber, () =>
      BigNumber.prototype.subtract.call(a, BigNumber.prototype.multiply.call(b, snapped))
    );
    return restoreNativeConstructor(a, result);
  }
  return withUnlimitedPrecision(decimalConstructor(a), () => a.sub(b.mul(snapped)));
}
