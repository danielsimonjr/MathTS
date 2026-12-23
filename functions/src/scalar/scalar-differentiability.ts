/**
 * Which operators stop a derivative on its way from a symbol to the root.
 * Internal: used by the gradient compiler and by the parameter fit.
 *
 * @packageDocumentation
 */

import {
  forEachScalar,
  getScalarOperator,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';

/** Result of {@link derivativeBarriers}. */
export interface DerivativeBarriers {
  /** First operator without a gradient that has one of the names below it. */
  readonly gradientless: string | undefined;
  /**
   * First operator that has one of the names below a step argument (`floor`,
   * `greater`, the condition of `cond`). Its derivative there is 0 almost
   * everywhere, so a gradient fit cannot see the parameter.
   */
  readonly step: string | undefined;
}

const NONE: DerivativeBarriers = Object.freeze({ gradientless: undefined, step: undefined });

function mentions(node: ScalarNode, names: ReadonlySet<string>): boolean {
  switch (node.kind) {
    case 'number':
      return false;
    case 'symbol':
      return names.has(node.name);
    case 'call':
      return mentions(node.arg, names);
    case 'op':
      return node.args.some((arg) => mentions(arg, names));
  }
}

/** Finds the operators of `node` that block a derivative with respect to `names`. */
export function derivativeBarriers(
  node: ScalarNode,
  names: Iterable<string> = []
): DerivativeBarriers {
  const wanted = new Set(names);
  if (wanted.size === 0 || typeof node !== 'object' || node === null) {
    return NONE;
  }
  let gradientless: string | undefined;
  let step: string | undefined;
  try {
    forEachScalar(node, (n) => {
      if (n.kind !== 'op' && n.kind !== 'call') return;
      const spec = getScalarOperator(n.kind === 'op' ? n.op : n.fn);
      if (spec === undefined) return;
      const args = n.kind === 'op' ? n.args : [n.arg];
      if (spec.differentiable === false && args.some((arg) => mentions(arg, wanted))) {
        gradientless ??= spec.name;
      }
      if (spec.stepArguments?.some((i) => args[i] !== undefined && mentions(args[i], wanted))) {
        step ??= spec.name;
      }
    });
  } catch (err) {
    // A malformed tree: the tape compiler reports it with its own message.
    if (err instanceof TypeError) return NONE;
    throw err;
  }
  return { gradientless, step };
}
