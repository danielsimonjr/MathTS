/**
 * Mutations as objects: a name, a weight and an operation (PySR `mutations`).
 *
 * @packageDocumentation
 */

import { mapScalar, type ScalarNode } from '@danielsimonjr/mathts-expression';
import type { SeededRng } from '@danielsimonjr/mathts-core';
import { simplifyScalarAlgebraic } from '../scalar-simplifier.js';
import {
  DEFAULT_MUTATION_WEIGHTS,
  mutateConstant,
  MUTATION_OPERATORS,
  simplifyConstants,
  type MutationSearchAccess,
  type MutationWeightKey,
  type ScalarMutationContext,
  type ScalarMutationOperator,
} from '../scalar-mutate.js';
import type {
  GenotypeMutation,
  ScalarGenotype,
} from '../expression-specs/abstract-expression-spec.js';
import { backsolveTree, type BacksolveOptions } from './backsolve.js';

/** What a mutation returns: a tree, or a tree with new values of the named parameters. */
export type MutationOutcome =
  ScalarNode | { readonly node: ScalarNode; readonly parameters: Float64Array };

/** Checks the weight of a mutation. */
function assertWeight(weight: unknown, name: string): asserts weight is number {
  if (typeof weight !== 'number') {
    throw new TypeError(`mutation '${name}': weight must be a number, got ${typeof weight}`);
  }
  if (!Number.isFinite(weight) || weight < 0) {
    throw new RangeError(`mutation '${name}': weight must be finite and >= 0, got ${weight}`);
  }
}

/**
 * Base class of the mutations that `searchScalars` and `SymbolicRegressor` accept in
 * `mutations` and `defaultMutations`. A mutation is drawn with a probability in
 * proportion to its weight; the built-in weights are in `DEFAULT_MUTATION_WEIGHTS`.
 *
 * `apply` must take every random number from `rng`, or a seed does not reproduce a run.
 * It returns `null` when it does not apply to the tree. The search checks the grammar.
 *
 * @example
 * ```ts
 * import { AbstractMutation, scalar, type ScalarNode } from '@danielsimonjr/mathts-functions';
 * class NegateMutation extends AbstractMutation {
 *   readonly name = 'negate';
 *   apply(node: ScalarNode): ScalarNode {
 *     return scalar.op('*', [scalar.number(-1), node]);
 *   }
 * }
 * new NegateMutation(0.5).weight; // 0.5
 * ```
 */
export abstract class AbstractMutation {
  /** Identifies the mutation. A built-in name replaces the built-in mutation. */
  abstract readonly name: string;
  /** Relative weight of the draw. */
  readonly weight: number;
  /** `true` when `apply` needs the whole evolved form and not one tree of it. */
  readonly wholeGenotype: boolean = false;
  /** `true` when an evolution that can reject a mutation always accepts this one. */
  readonly alwaysAccepted: boolean = false;

  constructor(weight = 1) {
    assertWeight(weight, new.target.name);
    this.weight = weight;
  }

  /** The changed tree, or `null` when the mutation does not apply. */
  abstract apply(
    node: ScalarNode,
    rng: SeededRng,
    context: ScalarMutationContext
  ): MutationOutcome | null;
}

/** A mutation from a name, an operator function and a weight. */
export class OperatorMutation extends AbstractMutation {
  readonly name: string;
  override readonly wholeGenotype: boolean;
  override readonly alwaysAccepted: boolean;
  private readonly operator: ScalarMutationOperator;

  constructor(
    name: string,
    operator: ScalarMutationOperator,
    weight = 1,
    options: { readonly wholeGenotype?: boolean; readonly alwaysAccepted?: boolean } = {}
  ) {
    super(weight);
    if (typeof name !== 'string' || name === '') {
      throw new TypeError('OperatorMutation: name must be a non-empty string');
    }
    if (typeof operator !== 'function') {
      throw new TypeError(`OperatorMutation: operator of '${name}' must be a function`);
    }
    this.name = name;
    this.operator = operator;
    this.wholeGenotype = options.wholeGenotype ?? false;
    this.alwaysAccepted = options.alwaysAccepted ?? false;
  }

  apply(node: ScalarNode, rng: SeededRng, context: ScalarMutationContext): ScalarNode | null {
    return this.operator(node, rng, context);
  }
}

/** Options of {@link ConstantMutation}. */
export interface ConstantMutationOptions {
  readonly weight?: number;
  /** Largest relative change at temperature 1. Default: the search's `perturbationFactor`. */
  readonly perturbationFactor?: number;
  /** Chance that the constant also changes sign. Default 0.01, as in PySR. */
  readonly negateProbability?: number;
}

/** Changes one constant of the tree. */
export class ConstantMutation extends AbstractMutation {
  readonly name = 'mutateConstant';
  private readonly overrides: Partial<ScalarMutationContext>;

  constructor(options: ConstantMutationOptions = {}) {
    super(options.weight ?? DEFAULT_MUTATION_WEIGHTS.mutateConstant);
    const { perturbationFactor, negateProbability = 0.01 } = options;
    if (
      perturbationFactor !== undefined &&
      !(perturbationFactor >= 0 && perturbationFactor < Infinity)
    ) {
      throw new RangeError(
        `ConstantMutation: perturbationFactor must be finite and >= 0, got ${perturbationFactor}`
      );
    }
    if (!(negateProbability >= 0 && negateProbability <= 1)) {
      throw new RangeError(
        `ConstantMutation: negateProbability must be in [0, 1], got ${negateProbability}`
      );
    }
    this.overrides = {
      negateProbability,
      ...(perturbationFactor === undefined ? {} : { perturbationFactor }),
    };
  }

  apply(node: ScalarNode, rng: SeededRng, context: ScalarMutationContext): ScalarNode | null {
    return mutateConstant(node, rng, { ...context, ...this.overrides });
  }
}

/** How {@link SimplifyMutation} simplifies. */
export type SimplifyMutationMode = 'constants' | 'combine' | 'algebraic';

/**
 * Simplifies the tree. `'combine'` (the default, as in SymbolicRegression.jl) folds
 * constant subtrees and merges the constants of nested sums, products and differences:
 * `(x + 1) + 2` becomes `x + 3`. `'constants'` only folds; `'algebraic'` runs the
 * expression simplifier.
 */
export class SimplifyMutation extends AbstractMutation {
  readonly name = 'simplifyConstants';
  override readonly alwaysAccepted = true;
  readonly mode: SimplifyMutationMode;

  constructor(options: { readonly weight?: number; readonly mode?: SimplifyMutationMode } = {}) {
    super(options.weight ?? DEFAULT_MUTATION_WEIGHTS.simplifyConstants);
    this.mode = options.mode ?? 'combine';
    if (!['constants', 'combine', 'algebraic'].includes(this.mode)) {
      throw new RangeError(
        `SimplifyMutation: mode must be 'constants', 'combine' or 'algebraic', got '${this.mode}'`
      );
    }
  }

  apply(node: ScalarNode): ScalarNode {
    if (this.mode === 'algebraic') return simplifyScalarAlgebraic(node);
    const folded = simplifyConstants(node);
    return this.mode === 'constants' ? folded : combineConstants(folded);
  }
}

/** Refits every constant that the `fit` options of the search allow. */
export class OptimizeMutation extends AbstractMutation {
  readonly name = 'optimize';
  override readonly wholeGenotype = true;
  override readonly alwaysAccepted = true;

  apply(node: ScalarNode, rng: SeededRng, context: ScalarMutationContext): MutationOutcome | null {
    return searchAccess(context, this.name).refit(node, rng);
  }
}

/**
 * Picks a subtree, solves the equation backwards for the values that it should have, and
 * replaces it with a weighted sum of features and subtrees of the population that fits
 * these values. The change is kept only when it lowers the loss.
 *
 * The search must have `+` and `*` in its grammar and no template or graph
 * `expressionSpec`. A tree of one node does not change.
 */
export class BacksolveMutation extends AbstractMutation {
  readonly name = 'backsolve';
  override readonly alwaysAccepted = true;
  private readonly options: BacksolveOptions;

  constructor(options: BacksolveOptions & { readonly weight?: number } = {}) {
    super(options.weight ?? 1);
    const { maxLibrarySize = 500, maxTerms = 8, minImprovement = 1e-3, nodeAttempts = 8 } = options;
    for (const [name, value] of Object.entries({ maxLibrarySize, maxTerms, nodeAttempts })) {
      if (!Number.isInteger(value) || value < 1) {
        throw new RangeError(`BacksolveMutation: ${name} must be an integer >= 1, got ${value}`);
      }
    }
    if (!(minImprovement >= 0 && minImprovement < Infinity)) {
      throw new RangeError(
        `BacksolveMutation: minImprovement must be finite and >= 0, got ${minImprovement}`
      );
    }
    this.options = { maxLibrarySize, maxTerms, minImprovement, nodeAttempts };
  }

  apply(node: ScalarNode, rng: SeededRng, context: ScalarMutationContext): ScalarNode | null {
    return backsolveTree(
      node,
      rng,
      context.grammar,
      searchAccess(context, this.name),
      this.options
    );
  }
}

function searchAccess(context: ScalarMutationContext, name: string): MutationSearchAccess {
  if (context.search === undefined) {
    throw new RangeError(`mutation '${name}' works inside a search only`);
  }
  return context.search;
}

/**
 * Merges the constants of nested sums, products and differences. Constant subtrees must
 * be folded already. A constant of a sum or a product moves to the right.
 */
export function combineConstants(node: ScalarNode): ScalarNode {
  return mapScalar(node, (n) => {
    if (n.kind !== 'op' || n.args.length !== 2) return n;
    const { op } = n;
    const [left, right] = n.args as readonly [ScalarNode, ScalarNode];
    if (left.kind !== 'number' && right.kind !== 'number') return n;
    const binary = (a: ScalarNode, b: ScalarNode): ScalarNode => ({ kind: 'op', op, args: [a, b] });
    const constant = (value: number): ScalarNode => ({ kind: 'number', value });
    const outer = left.kind === 'number' ? left.value : (right as { value: number }).value;
    const inner = left.kind === 'number' ? right : left;
    const nested =
      inner.kind === 'op' && inner.op === op && inner.args.length === 2 ? inner.args : undefined;
    const [a, b] = nested ?? [];
    if (op === '+' || op === '*') {
      const merge = (x: number): number => (op === '+' ? x + outer : x * outer);
      if (a?.kind === 'number') return binary(constant(merge(a.value)), b!);
      if (b?.kind === 'number') return binary(a!, constant(merge(b.value)));
      return binary(inner, constant(outer));
    }
    if (op !== '-') return n;
    if (left.kind === 'number') {
      // c - (d - x) = x - (d - c); c - (x - d) = (c + d) - x
      if (a?.kind === 'number') return binary(b!, constant(a.value - outer));
      if (b?.kind === 'number') return binary(constant(outer + b.value), a!);
      return n;
    }
    // (d - x) - c = (d - c) - x; (x - d) - c = x - (c + d)
    if (a?.kind === 'number') return binary(constant(a.value - outer), b!);
    if (b?.kind === 'number') return binary(a!, constant(outer + b.value));
    return n;
  });
}

/** One of the built-in mutations with its default weight, or with `weight`. */
export function builtInMutation(
  name: MutationWeightKey,
  weight: number = DEFAULT_MUTATION_WEIGHTS[name]
): AbstractMutation {
  if (!Object.hasOwn(MUTATION_OPERATORS, name)) {
    throw new RangeError(`builtInMutation: unknown mutation '${String(name)}'`);
  }
  return new OperatorMutation(name, MUTATION_OPERATORS[name], weight, {
    alwaysAccepted: name === 'simplifyConstants' || name === 'identity',
  });
}

/** Applies a mutation to an evolved form; `parameters` when the mutation refitted them. */
export function applyMutation(
  mutation: AbstractMutation,
  genotype: ScalarGenotype,
  node: ScalarNode,
  rng: SeededRng,
  context: ScalarMutationContext
): { readonly node: ScalarNode; readonly parameters?: Float64Array } | null {
  let parameters: Float64Array | undefined;
  const operator: ScalarMutationOperator = (tree, random, ctx) => {
    const outcome = mutation.apply(tree, random, ctx);
    if (outcome === null || !('node' in outcome)) return outcome;
    ({ parameters } = outcome);
    return outcome.node;
  };
  const next = mutation.wholeGenotype
    ? operator(node, rng, context)
    : genotype.mutate(operator, node, rng, context);
  return next === null ? null : { node: next, ...(parameters === undefined ? {} : { parameters }) };
}

/** Weights of the built-in mutations and of the two that are off by default. */
export type MutationWeights = Partial<
  Readonly<Record<MutationWeightKey | 'optimize' | 'backsolve', number>>
>;

/**
 * The mutations of one search in draw order: the built-in ones (or `defaults`), then
 * `optimize` and `backsolve` when they have a weight, then those of the genotype, then
 * `extra`. An entry of `extra` with a known name takes the place of the known one.
 *
 * @throws RangeError when a weight name is unknown or no weight is positive.
 */
export function mutationSchedule(
  weights: MutationWeights | undefined,
  defaults: readonly AbstractMutation[] | undefined,
  extra: readonly AbstractMutation[],
  ofGenotype: readonly GenotypeMutation[] = []
): readonly AbstractMutation[] {
  const given: Record<string, unknown> = { ...weights };
  const builtIn = Object.keys(MUTATION_OPERATORS) as MutationWeightKey[];
  const known = [...builtIn, 'optimize', 'backsolve'];
  for (const [name, weight] of Object.entries(given)) {
    if (!known.includes(name)) {
      throw new RangeError(`mutationWeights: unknown mutation '${name}'`);
    }
    if (weight === undefined) delete given[name];
    else assertWeight(weight, name);
  }
  const schedule = new Map<string, AbstractMutation>();
  if (defaults === undefined) {
    for (const name of builtIn) {
      const weight = (given[name] as number | undefined) ?? DEFAULT_MUTATION_WEIGHTS[name];
      schedule.set(name, builtInMutation(name, weight));
    }
  } else if (Object.keys(given).some((name) => builtIn.includes(name as MutationWeightKey))) {
    throw new RangeError(
      'mutationWeights: set the weights in defaultMutations when both are given'
    );
  }
  const optional = [
    ['optimize', (weight: number) => new OptimizeMutation(weight)],
    ['backsolve', (weight: number) => new BacksolveMutation({ weight })],
  ] as const;
  for (const [name, create] of optional) {
    const weight = given[name] as number | undefined;
    if (weight !== undefined && weight > 0) schedule.set(name, create(weight));
  }
  for (const { name, apply, weight } of ofGenotype) {
    schedule.set(name, new OperatorMutation(name, apply, weight, { wholeGenotype: true }));
  }
  for (const mutation of [...(defaults ?? []), ...extra]) {
    if (!(mutation instanceof AbstractMutation)) {
      throw new TypeError('mutations: every entry must be an AbstractMutation');
    }
    schedule.set(mutation.name, mutation);
  }
  const out = [...schedule.values()];
  if (!out.some(({ weight }) => weight > 0)) {
    throw new RangeError('mutation weights must have a positive sum');
  }
  return out;
}

/** Draws an index with a probability in proportion to `weights`. Uses one random number. */
export function drawWeighted(weights: readonly number[], rng: SeededRng): number {
  let sum = 0;
  for (const weight of weights) sum += weight;
  let u = rng.next() * sum;
  let last = -1;
  for (let i = 0; i < weights.length; i += 1) {
    if (weights[i] === 0) continue;
    last = i;
    u -= weights[i]!;
    if (u < 0) return i;
  }
  // Rounding in the running subtraction can leave u at 0 after the last weight.
  return last;
}
