/**
 * The ordinary expression specification: one tree over the data columns.
 *
 * @packageDocumentation
 */

import {
  enumerateScalars,
  scalarGrammarAccepts,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import { scalarToEquationString } from '../scalar-export.js';
import { crossoverSubtrees } from '../scalar-mutate.js';
import {
  AbstractExpressionSpec,
  type ExpressionSpecContext,
  type ScalarExpressionView,
  type ScalarGenotype,
} from './abstract-expression-spec.js';

/** One tree per genotype: every hook is the plain operation of the search. */
export const PLAIN_GENOTYPE: ScalarGenotype = {
  expand: (genotype) => genotype,
  accepts: (genotype, grammar) => scalarGrammarAccepts(grammar, genotype),
  enumerate: (grammar, limit) => enumerateScalars(grammar, { maxCandidates: limit }),
  mutate: (operator, genotype, rng, context) => operator(genotype, rng, context),
  crossover: crossoverSubtrees,
  complexity: (genotype, ofTree) => ofTree(genotype),
  map: (genotype, rewrite) => rewrite(genotype),
  view: (genotype): ScalarExpressionView => ({
    components: { expression: genotype },
    parameters: {},
    tree: genotype,
    toString: () => scalarToEquationString(genotype),
  }),
};

/** Wraps a tree; the genotype and the scored tree are the same. */
export class StandardExpressionSpec extends AbstractExpressionSpec {
  readonly kind = 'standard';

  createGenotype(_context: ExpressionSpecContext): ScalarGenotype {
    return PLAIN_GENOTYPE;
  }

  /** The view of a plain tree. */
  static view(tree: ScalarNode): ScalarExpressionView {
    return PLAIN_GENOTYPE.view(tree, []);
  }
}
