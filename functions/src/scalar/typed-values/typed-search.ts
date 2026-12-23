/**
 * Symbolic regression over columns of another element type.
 *
 * @packageDocumentation
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import {
  mapScalar,
  scalarSymbols,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import {
  AbstractExpressionSpec,
  type ExpressionSpecContext,
  type GenotypeMutation,
  type ScalarExpressionView,
  type ScalarGenotype,
} from '../expression-specs/abstract-expression-spec.js';
import { PLAIN_GENOTYPE } from '../expression-specs/standard-expression.js';
import { scalarToEquationString } from '../scalar-export.js';
import type { ScalarMutationContext } from '../scalar-mutate.js';
import {
  runScalarSearch,
  type ScalarSearchResult,
  type ScalarSearchRunOptions,
} from '../scalar-search.js';
import { compileScalarTyped, ScalarTypeSpec, type TypedBatchResult } from './scalar-type-spec.js';

/** Regression target over columns of `T`. */
export interface TypedSearchProblem<T> {
  readonly variables: readonly string[];
  /** One column per variable. */
  readonly columns: readonly (readonly T[])[];
  readonly observed: readonly T[];
}

/** Search options that work on numbers only, or that the typed search sets itself. */
const NUMERIC_OPTIONS = [
  'loss',
  'lossFunction',
  'lossFunctionExpression',
  'huberDelta',
  'invalidRows',
  'dimensions',
  'simplify',
  'parallel',
  'precision',
  'batching',
  'expressionSpec',
] as const;

/** Options of {@link searchTypedScalars}: those of `runScalarSearch` that suit any type. */
export type TypedSearchOptions<T> = Omit<
  ScalarSearchRunOptions,
  (typeof NUMERIC_OPTIONS)[number]
> & {
  readonly type: ScalarTypeSpec<T>;
  /** Different constants of type `T` in one tree. Default 2. */
  readonly constants?: number;
};

/** One equation over `T`. */
export interface TypedEquation<T> {
  readonly loss: number;
  readonly complexity: number;
  readonly node: ScalarNode;
  /** Values of the constants in `node`. */
  readonly constants: Readonly<Record<string, T>>;
  /** Values on new columns. */
  evaluate(columns: readonly (readonly T[])[]): TypedBatchResult<T>;
  toString(): string;
}

/** Result of {@link searchTypedScalars}. */
export interface TypedSearchResult<T> extends Pick<
  ScalarSearchResult,
  'stopReason' | 'evaluations' | 'seed' | 'checkpoint'
> {
  /** Best equation per complexity, small ones first. */
  readonly front: readonly TypedEquation<T>[];
}

const constantName = (index: number): string => `#c${index + 1}`;

/**
 * Plain trees with constants of type `T` as leaves. A type with real components has
 * `count` fitted constants. Without them a constant is a name in `pool`, and the
 * mutation gives a tree a new name.
 */
class TypedSpec<T> extends AbstractExpressionSpec {
  readonly kind = 'typed';
  readonly pool = new Map<string, T>();
  private readonly templates: readonly T[];
  private readonly components: readonly (readonly number[])[];
  private readonly type: ScalarTypeSpec<T>;

  constructor(type: ScalarTypeSpec<T>, count: number, rng: SeededRng) {
    super();
    this.type = type;
    const { sample, scalarConstants } = type.definition;
    this.templates = Array.from({ length: count }, () => sample(rng));
    this.components =
      scalarConstants === undefined ? [] : this.templates.map((value) => scalarConstants(value));
    if (scalarConstants === undefined) {
      this.templates.forEach((value, i) => this.pool.set(constantName(i), value));
    }
  }

  override get parameterNames(): readonly string[] {
    return this.components.flatMap((parts, i) =>
      parts.map((_, k) => `${constantName(i)}_${k + 1}`)
    );
  }

  /** The constants that `node` uses, for the fitted `parameters`. */
  constantsOf(node: ScalarNode, parameters: ArrayLike<number>): Record<string, T> {
    const used = scalarSymbols(node).filter((name) => name.startsWith('#c'));
    const { withScalarConstants } = this.type.definition;
    if (withScalarConstants === undefined) {
      return Object.fromEntries(used.map((name) => [name, this.pool.get(name)!]));
    }
    const out: Record<string, T> = {};
    let start = 0;
    this.components.forEach(({ length }, i) => {
      const name = constantName(i);
      if (used.includes(name)) {
        const values = Array.from({ length }, (_, k) => parameters[start + k]!);
        out[name] = withScalarConstants(this.templates[i]!, values);
      }
      start += length;
    });
    return out;
  }

  createGenotype(_context: ExpressionSpecContext): ScalarGenotype {
    const leaves = this.templates.map((_, i) => constantName(i));
    // The pool grows, so acceptance looks at every name in it.
    const typed = (grammar: ScalarGrammar): ScalarGrammar => ({ ...grammar, parameters: leaves });
    const accepts = (node: ScalarNode, grammar: ScalarGrammar): boolean => {
      const known =
        this.pool.size === 0
          ? node
          : mapScalar(node, (n) =>
              n.kind === 'symbol' && this.pool.has(n.name) ? { ...n, name: leaves[0]! } : n
            );
      return PLAIN_GENOTYPE.accepts(known, typed(grammar));
    };
    const context = (c: ScalarMutationContext): ScalarMutationContext => ({
      ...c,
      grammar: typed(c.grammar),
    });
    const { mutate, scalarConstants } = this.type.definition;
    const mutations: readonly GenotypeMutation[] =
      mutate === undefined || scalarConstants !== undefined
        ? []
        : [
            {
              name: 'mutateTypedConstant',
              weight: 5,
              apply: (node, rng, { temperature }) => {
                const names = scalarSymbols(node).filter((name) => this.pool.has(name));
                if (names.length === 0) return null;
                const old = names[rng.nextInt(names.length)]!;
                const name = constantName(this.pool.size);
                this.pool.set(name, mutate(this.pool.get(old)!, rng, temperature));
                return mapScalar(node, (n) =>
                  n.kind === 'symbol' && n.name === old ? { ...n, name } : n
                );
              },
            },
          ];
    return {
      ...PLAIN_GENOTYPE,
      accepts,
      enumerate: (grammar, limit) => PLAIN_GENOTYPE.enumerate(typed(grammar), limit),
      mutate: (operator, node, rng, c) => operator(node, rng, context(c)),
      crossover: (left, right, rng, c) => PLAIN_GENOTYPE.crossover(left, right, rng, context(c)),
      ...(mutations.length === 0 ? {} : { mutations }),
      view: (node): ScalarExpressionView => PLAIN_GENOTYPE.view(node, []),
    };
  }
}

/**
 * Symbolic regression over complex numbers or any other {@link ScalarTypeSpec}. Trees
 * have literals of the grammar and constants of type `T`. The loss of a tree is the sum
 * of the loss of the type over the rows, times `rowWeights`; a tree with an invalid row
 * has loss `Infinity`.
 *
 * @example
 * ```ts
 * import { complexScalarType, searchTypedScalars } from '@danielsimonjr/mathts-functions';
 * import { Complex } from '@danielsimonjr/mathts-core';
 * const z = [new Complex(1, 2), new Complex(0, 1), new Complex(-1, 1), new Complex(2, 0)];
 * const result = await searchTypedScalars(
 *   { variables: ['z'], columns: [z], observed: z.map((v) => v.multiply(new Complex(0, 3))) },
 *   {
 *     type: complexScalarType(),
 *     grammar: { variables: ['z'], binary: ['*'], unary: [], maxSize: 5 },
 *     seed: 1,
 *     maxEvaluations: 100,
 *     optimizeProbability: 1,
 *   }
 * );
 * result.front.at(-1)!.loss < 1e-20; // true
 * ```
 */
export async function searchTypedScalars<T>(
  problem: TypedSearchProblem<T>,
  options: TypedSearchOptions<T>
): Promise<TypedSearchResult<T>> {
  const { type, constants = 2, ...rest } = options;
  if (!(type instanceof ScalarTypeSpec)) {
    throw new TypeError('searchTypedScalars: type must be a ScalarTypeSpec');
  }
  if (!Number.isInteger(constants) || constants < 1) {
    throw new RangeError(`searchTypedScalars: constants must be an integer >= 1, got ${constants}`);
  }
  for (const name of NUMERIC_OPTIONS) {
    if (Object.hasOwn(rest, name)) {
      throw new RangeError(`searchTypedScalars: '${name}' is not an option of a typed search`);
    }
  }
  const { variables, columns, observed } = problem;
  if (columns.some((column) => column.length !== observed.length)) {
    throw new RangeError('searchTypedScalars: every column must have the length of observed');
  }
  const { isValid = () => true, loss, scalarConstants } = type.definition;
  const bad = observed.findIndex((value) => !isValid(value));
  if (bad >= 0) throw new RangeError(`searchTypedScalars: observed[${bad}] is not valid`);
  if (scalarConstants === undefined && options.resumeFrom !== undefined) {
    throw new RangeError(
      `searchTypedScalars: a search over '${type.name}', which has no scalarConstants, cannot resume`
    );
  }
  for (const op of [
    ...options.grammar.unary,
    ...options.grammar.binary,
    ...(options.grammar.nary ?? []),
  ]) {
    type.operator(op);
  }

  const seed = options.rng?.seed ?? options.seed ?? options.resumeFrom?.seed ?? 0;
  const spec = new TypedSpec(type, constants, createSeededRng(seed).fork('typed-constants'));
  const rows = observed.length;
  const compile = (node: ScalarNode, parameters: ArrayLike<number>) =>
    compileScalarTyped(node, { type, variables, constants: spec.constantsOf(node, parameters) });
  const placeholder = new Float64Array(rows);
  const result = await runScalarSearch(
    { variables, columns: columns.map(() => placeholder), observed: placeholder },
    {
      ...rest,
      expressionSpec: spec,
      lossFunction: (node, { parameters, weights }) => {
        const { values, valid } = compile(node, parameters).evaluate(columns, rows);
        let sum = 0;
        let total = 0;
        for (let i = 0; i < rows; i += 1) {
          const weight = weights === undefined ? 1 : weights[i]!;
          if (weight === 0) continue;
          if (valid[i] === 0) return Infinity;
          sum += weight * loss(values[i]!, observed[i]!);
          total += weight;
        }
        return options.lossReduction === 'mean' ? sum / total : sum;
      },
    }
  );
  const format = type.definition.format ?? String;
  const { stopReason, evaluations, checkpoint } = result;
  return {
    stopReason,
    evaluations,
    checkpoint,
    seed: result.seed,
    front: result.front.map(({ item: node, ...row }, i) => {
      const parameters = result.fittedParameters[i]!;
      const values = spec.constantsOf(node, parameters);
      return {
        loss: row.loss,
        complexity: row.complexity,
        node,
        constants: values,
        evaluate: (data) => compile(node, parameters).evaluate(data),
        toString: () =>
          Object.entries(values).reduce(
            // A name can be the start of another one: replace the whole name only.
            (text, [name, value]) =>
              text.replaceAll(new RegExp(`${name}(?!\\d)`, 'g'), () => `(${format(value)})`),
            scalarToEquationString(node)
          ),
      };
    }),
  };
}
