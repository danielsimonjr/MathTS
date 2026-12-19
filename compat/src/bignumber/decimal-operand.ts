import { Decimal } from 'decimal.js';
import type { runWithConfig } from '@danielsimonjr/mathts-functions';
import { BigNumber as CompatBigNumber, type CompatDecimalBigNumberCtor } from './bignumber.js';
import { INSTANCE_PRECISION_GETTER } from './compat-bignumber-instance.js';

/** Configuration accepted by runWithConfig. */
export type ConfigSlice = Parameters<typeof runWithConfig>[0];
/** Constructor for a decimal.js fallback class. */
export type DecimalCtor = typeof Decimal;

/** Decimal fallback classes scoped to the precision and rounding mode of the owner. */
const decimalClasses = new Map<string, DecimalCtor>();

/** Get the cached Decimal class for the requested precision, rounding mode and exponent bounds. */
export function decimalClassAt(
  precision: number,
  owner: CompatDecimalBigNumberCtor,
  bounds?: Pick<DecimalCtor, 'minE' | 'maxE'>
): DecimalCtor {
  const { rounding = Decimal.ROUND_HALF_UP } = owner as typeof CompatBigNumber;
  const key = `${precision}/${rounding}` + (bounds ? `/${bounds.minE}/${bounds.maxE}` : '');
  let cls = decimalClasses.get(key);
  if (cls === undefined) {
    cls = Decimal.clone({
      precision,
      rounding: rounding as Decimal.Rounding,
      modulo: Decimal.EUCLID,
      ...bounds,
    });
    decimalClasses.set(key, cls);
  }
  return cls;
}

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
