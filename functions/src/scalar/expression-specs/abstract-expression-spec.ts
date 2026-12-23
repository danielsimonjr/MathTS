/**
 * Expression specifications: what a search evolves, and which scalar tree is scored
 * for it (PySR `AbstractExpressionSpec`).
 *
 * @packageDocumentation
 */

import {
  scalarTuple,
  scalarTupleParts,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import type { SeededRng } from '@danielsimonjr/mathts-core';
import type { ScalarMutationContext, ScalarMutationOperator } from '../scalar-mutate.js';
import {
  toJaxSource,
  toJsSource,
  toSympySource,
  toTorchSource,
  type ScalarCodeExportOptions,
} from '../scalar-export.js';

/** What a specification knows about the search it is used in. */
export interface ExpressionSpecContext {
  /** Operators, literals and size limit; `variables` are the data columns. */
  readonly grammar: ScalarGrammar;
  /** Data columns, in the order of `grammar.variables`. */
  readonly columns: readonly Float64Array[];
  /** Fitted parameters of the search. */
  readonly parameterNames: readonly string[];
}

/** One search result in the terms of its specification. */
export interface ScalarExpressionView {
  /** The evolved parts by name. */
  readonly components: Readonly<Record<string, ScalarNode>>;
  /** Fitted parameter vectors by name. */
  readonly parameters: Readonly<Record<string, readonly number[]>>;
  /** The tree that was scored, with every part substituted. */
  readonly tree: ScalarNode;
  toString(): string;
}

/** A mutation of a whole genotype, drawn along with the built-in ones by weight. */
export interface GenotypeMutation {
  readonly name: string;
  /** Relative weight on the scale of `DEFAULT_MUTATION_WEIGHTS`. */
  readonly weight: number;
  readonly apply: ScalarMutationOperator;
}

/**
 * The evolved form of an expression. A genotype is one `ScalarNode`; it may hold
 * several trees (`scalarTuple`). Every method must be a pure function of its
 * arguments, and random draws must come from `rng`, or a seed does not reproduce a run.
 */
export interface ScalarGenotype {
  /** The scalar tree that is scored, fitted and reported for `genotype`. */
  expand(genotype: ScalarNode): ScalarNode;
  /** Whether `genotype` is inside `grammar` with at most `grammar.maxSize` nodes. */
  accepts(genotype: ScalarNode, grammar: ScalarGrammar): boolean;
  /** Distinct genotypes, small ones first, for the initial population. */
  enumerate(grammar: ScalarGrammar, limit: number): Iterable<ScalarNode>;
  /** Applies one mutation to a part of `genotype`; `null` when it does not apply. */
  mutate(
    operator: ScalarMutationOperator,
    genotype: ScalarNode,
    rng: SeededRng,
    context: ScalarMutationContext
  ): ScalarNode | null;
  /** Combines two genotypes; `null` when no child is inside the grammar. */
  crossover(
    left: ScalarNode,
    right: ScalarNode,
    rng: SeededRng,
    context: ScalarMutationContext
  ): ScalarNode | null;
  /** Complexity from the complexity of single trees. */
  complexity(genotype: ScalarNode, ofTree: (tree: ScalarNode) => number): number;
  /** `genotype` with `rewrite` applied to each tree in it. */
  map(genotype: ScalarNode, rewrite: (tree: ScalarNode) => ScalarNode): ScalarNode;
  /** Mutations that exist only for this form. */
  readonly mutations?: readonly GenotypeMutation[];
  /** The result row for `genotype`. */
  view(genotype: ScalarNode, parameters: ArrayLike<number>): ScalarExpressionView;
}

/** Source text of one expression per export target. */
export interface ExpressionSpecExports {
  readonly js: string;
  readonly sympy: string;
  readonly jax: string;
  readonly torch: string;
}

/**
 * Base class of the expression specifications. `searchScalars` and
 * `SymbolicRegressor` take an instance as `expressionSpec`.
 *
 * A subclass defines {@link createGenotype}. Results are plain scalar trees, so every
 * specification can be exported; a subclass overrides {@link createExports} to change
 * the text.
 *
 * @example
 * ```ts
 * import { AbstractExpressionSpec, StandardExpressionSpec } from '@danielsimonjr/mathts-functions';
 * new StandardExpressionSpec() instanceof AbstractExpressionSpec; // true
 * ```
 */
export abstract class AbstractExpressionSpec {
  /** Name of the expression family, for example `'template'`. */
  abstract readonly kind: string;

  /** Parameter names that the search must fit, besides those of the grammar. */
  get parameterNames(): readonly string[] {
    return [];
  }

  /**
   * The evolved form for one search. Checks the specification against the search.
   *
   * @throws RangeError when they do not fit together.
   */
  abstract createGenotype(context: ExpressionSpecContext): ScalarGenotype;

  /** Source text of a scored tree in every target. */
  createExports(tree: ScalarNode, options?: ScalarCodeExportOptions): ExpressionSpecExports {
    return {
      js: toJsSource(tree, options),
      sympy: toSympySource(tree, options),
      jax: toJaxSource(tree, options),
      torch: toTorchSource(tree, options),
    };
  }
}

/** The trees of a tuple genotype. */
export function genotypeParts(genotype: ScalarNode): readonly ScalarNode[] {
  return scalarTupleParts(genotype) ?? [genotype];
}

/** `complexity` of a genotype that is a tuple of trees: the sum over the trees. */
export function tupleComplexity(
  genotype: ScalarNode,
  ofTree: (tree: ScalarNode) => number
): number {
  return genotypeParts(genotype).reduce((sum, part) => sum + ofTree(part), 0);
}

/** `map` of a genotype that is a tuple of trees. */
export function mapTuple(
  genotype: ScalarNode,
  rewrite: (tree: ScalarNode) => ScalarNode
): ScalarNode {
  return scalarTuple(genotypeParts(genotype).map(rewrite));
}
