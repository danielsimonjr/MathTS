/**
 * Facts about the parameters of an exact computation.
 *
 * A symbol that is known to be positive becomes a positive symbol of the kernel, and a negative
 * one becomes minus a positive symbol. The answer is written back in the original symbols.
 *
 * @packageDocumentation
 */

import {
  type AssumptionInput,
  assumptionsOf,
} from '../../../../functions/src/typed/algebra/assumptions-store.js';
import { type Sx, sxFreeSymbols, sxNeg, sxReplaceSymbol, sxSubstitute, sxSym } from './sx.js';

/** An expression with its assumptions applied, and the way back. */
export interface AssumedExpression {
  readonly expression: Sx;
  /** Write a result in the original symbols. */
  restore(e: Sx): Sx;
}

const FIXED = new Set(['pi', 'i']);

/** Apply the local assumptions and the global ones of `assume` to the symbols of `e`. */
export function applyAssumptions(
  e: Sx,
  local?: AssumptionInput,
  except: readonly string[] = []
): AssumedExpression {
  const forward = new Map<string, Sx>();
  const backward: Array<[string, Sx]> = [];
  for (const name of sxFreeSymbols(e)) {
    if (FIXED.has(name) || except.includes(name)) continue;
    const facts = assumptionsOf(name, local);
    if (facts.has('positive')) {
      forward.set(name, sxSym(name, true));
      backward.push([name, sxSym(name)]);
    } else if (facts.has('negative')) {
      const mirror = `${name}_negative_`;
      forward.set(name, sxNeg(sxSym(mirror, true)));
      backward.push([mirror, sxNeg(sxSym(name))]);
    }
  }
  return {
    expression: forward.size === 0 ? e : sxSubstitute(e, forward),
    restore: (x) => backward.reduce((r, [name, value]) => sxReplaceSymbol(r, name, value), x),
  };
}
