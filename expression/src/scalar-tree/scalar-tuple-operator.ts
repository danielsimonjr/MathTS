/**
 * The operators `#tupleN` of the tuple nodes.
 *
 * @packageDocumentation
 */

import { defineNaryOperator, type ScalarNaryOperatorSpec } from './scalar-operator-spec.js';

/** The name of a tuple operator; group 1 is the number of parts. */
export const TUPLE_NAME = /^#tuple([1-9]\d*)$/;
const specs = new Map<string, ScalarNaryOperatorSpec>();

/**
 * Specification of a `#tupleN` operator, or `undefined` for another name.
 * @internal
 */
export function tupleOperatorSpec(name: string): ScalarNaryOperatorSpec | undefined {
  const known = specs.get(name);
  if (known !== undefined) return known;
  const match = TUPLE_NAME.exec(name);
  if (match === null) return undefined;
  const arity = Number(match[1]);
  const spec = defineNaryOperator({
    name,
    arity,
    complexity: 0,
    evaluate: () => Number.NaN,
    gradient: () => new Array<number>(arity).fill(Number.NaN),
    tex: (...parts) => `\\left(${parts.join(',')}\\right)`,
    customTex: true,
    dimension: { kind: 'dimensionless' },
  });
  specs.set(name, spec);
  return spec;
}
