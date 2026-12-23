/**
 * A tree of a scalar search with its evaluation.
 *
 * @packageDocumentation
 */
import type { ScalarNode } from '@danielsimonjr/mathts-expression';

/**
 * Defines one evaluated tree: its node, key, loss, complexity and parameters.
 * @internal Exported for the unit tests, not the package barrel.
 */
export interface EvaluatedIndividual {
  readonly node: ScalarNode;
  readonly key: string;
  readonly loss: number;
  readonly complexity: number;
  readonly parameters: Float64Array;
}
