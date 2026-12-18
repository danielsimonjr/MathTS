/**
 * Round a unit to a number of decimals in a target unit, exactly.
 *
 * `ceil(unit('2.567 m'), 2, unit('cm'))` converts 2.567 m to centimetres and rounds to two
 * decimals. Through doubles the converted value can be 256.70000000000005, and the directed
 * rounding of the scalar layer then needs its comparison tolerance (`relTol`/`absTol`) to snap
 * that back to 256.7: under `relTol: 1e-3` it gave 256.71 cm (#1877). A unit read from a
 * number holds the exact quantity it denotes, so the value in the target unit is an exact
 * rational (2567/10 cm) and the rounding needs no tolerance at all.
 *
 * @module @danielsimonjr/mathts-arithmetic/arith-factories/rounding/round-unit-exact
 */
import { exactScaleToNumber, ratioExactScale } from '@danielsimonjr/mathts-core';
import { exactUnitValueIn } from '@danielsimonjr/mathts-core/internal';
import type { UnitInstance } from '@danielsimonjr/mathts-core/internal';

/** How a rational is rounded to an integer. `round` breaks a tie away from zero. */
export type ExactRoundMode = 'ceil' | 'floor' | 'fix' | 'round';

/** `num / den` rounded to an integer by `mode` (`den > 0`). */
function roundQuotient(num: bigint, den: bigint, mode: ExactRoundMode): bigint {
  const q = num / den; // truncates toward zero
  const r = num % den;
  if (r === 0n) return q;
  const negative = num < 0n;
  switch (mode) {
    case 'fix':
      return q;
    case 'ceil':
      return negative ? q : q + 1n;
    case 'floor':
      return negative ? q - 1n : q;
    case 'round': {
      const twice = 2n * (negative ? -r : r);
      if (twice < den) return q;
      return negative ? q - 1n : q + 1n;
    }
  }
}

/**
 * The value of `x` in the valueless `target`, rounded by `mode` to `decimals` decimals, as
 * the nearest double; undefined when `x` has no exact value in `target` (a computed value, a
 * non-number value, a π ratio, an affine or logarithmic unit) or `decimals` is not an
 * integer in 0..15. The caller then takes the scalar route.
 *
 * @example
 * exactRoundedValueIn(unit('2.567 m'), unit('cm'), 2, 'ceil') // 256.7
 */
export function exactRoundedValueIn(
  x: unknown,
  target: unknown,
  decimals: number,
  mode: ExactRoundMode
): number | undefined {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 15) return undefined;
  const exact = exactUnitValueIn(x as UnitInstance, target as UnitInstance);
  if (exact === undefined) return undefined;
  const shift = 10n ** BigInt(decimals);
  const sign = exact.den < 0n ? -1n : 1n;
  const k = roundQuotient(sign * exact.num * shift, sign * exact.den, mode);
  return exactScaleToNumber(ratioExactScale(k, shift));
}
