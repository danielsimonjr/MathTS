/**
 * Several scalar trees in one node.
 *
 * A search over a record of trees (a template with parts `f` and `g`, a graph with
 * shared parts, a constant with a real and an imaginary component) keeps the record
 * as one {@link ScalarNode}, so keys, checkpoints and constant fits work unchanged.
 * The operator name `#tupleN` is not an identifier, so no grammar, formula or custom
 * operator can contain it. A tuple has no value: evaluation reports it as invalid.
 *
 * @packageDocumentation
 */

import type { ScalarNode } from './scalar-builder.js';
import type { CustomScalarOperatorName } from './scalar-operators.js';
import { TUPLE_NAME } from './scalar-tuple-operator.js';

/**
 * Put `parts` into one node. Its complexity is the sum over the parts.
 *
 * @throws RangeError when `parts` is empty.
 *
 * @example
 * ```ts
 * import { createScalarBuilder, scalarTuple, scalarTupleParts } from '@danielsimonjr/mathts-expression';
 * const b = createScalarBuilder();
 * scalarTupleParts(scalarTuple([b.symbol('x'), b.number(2)]))?.length; // 2
 * ```
 */
export function scalarTuple(parts: readonly ScalarNode[]): ScalarNode {
  if (parts.length === 0) throw new RangeError('scalarTuple: expected at least one part');
  const op = `#tuple${parts.length}` as CustomScalarOperatorName;
  return { kind: 'op', op, args: parts.slice() };
}

/** The parts of a {@link scalarTuple} node, or `undefined` for any other node. */
export function scalarTupleParts(node: ScalarNode): readonly ScalarNode[] | undefined {
  return node.kind === 'op' && TUPLE_NAME.test(node.op) ? node.args : undefined;
}
