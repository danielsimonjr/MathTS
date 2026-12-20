import type { runWithConfig } from '@danielsimonjr/mathts-functions';
import { BigNumber as CompatBigNumber, type CompatDecimalBigNumberCtor } from './bignumber.js';
import { INSTANCE_PRECISION_GETTER } from './compat-bignumber-instance.js';

/** Configuration accepted by runWithConfig. */
export type ConfigSlice = Parameters<typeof runWithConfig>[0];
/** The precision a compat instance BigNumber class carries, or `fallback` for another class. */
export function precisionOfClass(ctor: unknown, fallback: number): number {
  const getter =
    typeof ctor === 'function'
      ? (ctor as unknown as Record<symbol, unknown>)[INSTANCE_PRECISION_GETTER]
      : undefined;
  return typeof getter === 'function' ? (getter as () => number)() : fallback;
}

/** The precision of the class of `operand`: its own instance's, or `fallback` for a classless value. */
export function precisionOfOperand(operand: unknown, fallback: number): number {
  if (!(operand instanceof CompatBigNumber)) return fallback;
  return precisionOfClass(operand.constructor, fallback);
}

/** Select the operand constructor or use the instance constructor for a classless value. */
export function ctorOfOperand(
  operand: unknown,
  instanceCtor: CompatDecimalBigNumberCtor
): CompatDecimalBigNumberCtor {
  if (!(operand instanceof CompatBigNumber)) return instanceCtor;
  const operandCtor = operand.constructor as CompatDecimalBigNumberCtor;
  return operandCtor === CompatBigNumber ? instanceCtor : operandCtor;
}
