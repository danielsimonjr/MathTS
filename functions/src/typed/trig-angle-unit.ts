/**
 * Shared angle-Unit handling for typed trigonometry (mathjs parity).
 *
 * The unit's SI-normalized {@link UnitInstance.value} is already in radians;
 * apply the numeric kernel to that value.
 */
import { BigNumber, Complex, isBigNumber, isComplex, isFraction } from '@danielsimonjr/mathts-core';
import type { UnitInstance } from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';

type TrigKernel = (x: number) => number;
type ComplexTrigKernel = (x: Complex) => Complex;

/**
 * Apply a trig kernel to an angle unit.
 *
 * Non-angle units throw `DimensionError`. A numeric value uses `numberKernel`;
 * a complex value uses `complexKernel`. The unit's SI value is already radians.
 *
 * @param u - Angle unit (radians, degrees, gradians, or cycles)
 * @param fnName - Public function name, used in the dimension error
 * @param numberKernel - Real kernel, given the angle in radians
 * @param complexKernel - Complex kernel, given the angle in radians
 * @param decimalKernel - Decimal kernel for BigNumber, bigint and rational radians
 * @returns The kernel result
 */
export function trigFromAngleUnit(
  u: UnitInstance,
  fnName: string,
  numberKernel: TrigKernel,
  complexKernel: ComplexTrigKernel,
  decimalKernel: (x: BigNumber) => BigNumber
): number | Complex | BigNumber {
  if (!u.hasBase('ANGLE')) {
    throw new DimensionError(`Unit in function ${fnName} is no angle`);
  }
  if (u.value === null || u.value === undefined) {
    throw new TypeError(`Cannot apply ${fnName} to a valueless unit`);
  }
  const v = u.value;
  if (typeof v === 'number') return numberKernel(v);
  if (isComplex(v)) return complexKernel(v as Complex);
  if (isBigNumber(v)) return decimalKernel(v);
  if (isFraction(v)) return decimalKernel(BigNumber.fromFraction(v));
  if (typeof v === 'bigint') return decimalKernel(BigNumber.from(v));
  throw new TypeError(`Unexpected type of angle unit value in function ${fnName}`);
}
