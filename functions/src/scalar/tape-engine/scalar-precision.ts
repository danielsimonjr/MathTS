/**
 * Rounding to IEEE 754 binary32 and binary16 for the `precision` option of
 * `compileScalar` and `searchScalars` (PySR `precision=32`, `precision=16`).
 *
 * @packageDocumentation
 */

/** Width in bits of the numbers an evaluator works with; 64 is a JavaScript number. */
export type ScalarPrecision = 16 | 32 | 64;

const HALF_OVERFLOW = 65520;
const HALF_MIN_NORMAL = 2 ** -14;
const HALF_SUBNORMAL_ULP = 2 ** -24;

/** `x` rounded to an integer, a tie to the even one; `|x| < 2^52`. */
function roundTiesToEven(x: number): number {
  const magnitude = Math.abs(x);
  const rounded = magnitude + 2 ** 52 - 2 ** 52;
  return x < 0 ? -rounded : rounded;
}

/**
 * `x` rounded once to the nearest binary16 number, a tie to the even one.
 * Values of 65520 and more become infinite.
 */
export function roundToHalf(x: number): number {
  if (x === 0 || !Number.isFinite(x)) return x;
  const magnitude = Math.abs(x);
  if (magnitude >= HALF_OVERFLOW) return x < 0 ? -Infinity : Infinity;
  if (magnitude < HALF_MIN_NORMAL) {
    const units = roundTiesToEven(x / HALF_SUBNORMAL_ULP);
    return units === 0 ? (x < 0 ? -0 : 0) : units * HALF_SUBNORMAL_ULP;
  }
  // The binary16 step at x: 2^(floor(log2 |x|) - 10), 11 significant bits.
  let exponent = Math.floor(Math.log2(magnitude));
  if (2 ** exponent > magnitude) exponent -= 1;
  else if (2 ** (exponent + 1) <= magnitude) exponent += 1;
  const step = 2 ** (exponent - 10);
  return roundTiesToEven(x / step) * step;
}

/** `x` rounded to `precision`. */
export function roundToPrecision(x: number, precision: ScalarPrecision): number {
  return precision === 64 ? x : precision === 32 ? Math.fround(x) : roundToHalf(x);
}

/** Rounds the first `n` entries of `column` in place. */
export function roundColumn(column: Float64Array, n: number, precision: ScalarPrecision): void {
  if (precision === 32) {
    for (let i = 0; i < n; i++) column[i] = Math.fround(column[i]!);
  } else if (precision === 16) {
    for (let i = 0; i < n; i++) column[i] = roundToHalf(column[i]!);
  }
}

/**
 * Checks a `precision` option.
 *
 * @throws TypeError when it is not a number.
 * @throws RangeError when it is not 16, 32 or 64.
 */
export function assertScalarPrecision(
  precision: unknown,
  prefix: string
): asserts precision is ScalarPrecision {
  if (typeof precision !== 'number') {
    throw new TypeError(`${prefix} precision must be 16, 32 or 64, got ${typeof precision}`);
  }
  if (precision !== 16 && precision !== 32 && precision !== 64) {
    throw new RangeError(`${prefix} precision must be 16, 32 or 64, got ${precision}`);
  }
}
