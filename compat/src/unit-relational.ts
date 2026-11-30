/**
 * The Unit adapter of `sign` on the compat instance (#1552 / G04): a call with a Unit
 * goes to the activated `sign` factory, which accepts Units as mathjs does.
 */
import { isUnit } from '@danielsimonjr/mathts-core';
import { factory_sign } from '@danielsimonjr/mathts-functions';

function containsUnit(value: unknown): boolean {
  if (isUnit(value)) return true;
  if (Array.isArray(value)) return value.some(containsUnit);
  return false;
}

type VariadicOp = (...args: unknown[]) => unknown;

/**
 * mathjs `sign` accepts Units. The native typed function does not; route those calls
 * through the activated factory (thin adapter, no reimplementation).
 */
export function wrapUnitExtrema(native: VariadicOp, factoryOp: VariadicOp): VariadicOp {
  return (...args: unknown[]) => (args.some(containsUnit) ? factoryOp(...args) : native(...args));
}

export const factorySignUnits = factory_sign as VariadicOp;
