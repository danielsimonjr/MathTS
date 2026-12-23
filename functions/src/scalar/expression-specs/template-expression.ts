/**
 * Template expressions: several evolved sub-expressions in a fixed structure
 * (SymbolicRegression.jl `TemplateExpression`, PySR `TemplateExpressionSpec`).
 *
 * @packageDocumentation
 */

import {
  enumerateScalars,
  scalarGrammarAccepts,
  scalarSize,
  scalarTuple,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import { compileScalar } from '../scalar-compile.js';
import { scalarToEquationString } from '../scalar-export.js';
import { crossoverSubtrees } from '../scalar-mutate.js';
import {
  AbstractExpressionSpec,
  genotypeParts,
  mapTuple,
  tupleComplexity,
  type ExpressionSpecContext,
  type ScalarExpressionView,
  type ScalarGenotype,
} from './abstract-expression-spec.js';
import { ComposableExpression } from './composable-expression.js';
import {
  argumentSymbols,
  buildTemplateSkeleton,
  parameterElement,
  type TemplateCombiner,
  type TemplateSkeleton,
} from './template-combiner.js';
import { hasSymbolicDerivative } from './scalar-tree-derivative.js';

const IDENTIFIER = /^[A-Za-z_]\w*$/;

/** Fields of a {@link TemplateExpressionSpec}. */
export interface TemplateExpressionDefinition {
  /** Names of the sub-expressions that the search evolves, for example `['f', 'g']`. */
  readonly expressions: readonly string[];
  /** Names of the data columns that `combine` uses. */
  readonly variables: readonly string[];
  /** Length of each fitted parameter vector, for example `{ p: 2 }`. */
  readonly parameters?: Readonly<Record<string, number>>;
  /**
   * The structure. As text: `'sin(f(x1, x2)) + p[1] * g(x3)^2'`, with 1-based
   * parameter indices, `p[class]` for a column of integers, `D(f, 1)(x1)` for a
   * partial derivative, and local values (`a = f(x1); a^2 + a`). As a callback: a function that builds the tree.
   */
  readonly combine: string | TemplateCombiner;
}

function assertNames(names: unknown, field: string): asserts names is readonly string[] {
  if (!Array.isArray(names) || names.some((name) => typeof name !== 'string')) {
    throw new TypeError(`TemplateExpressionSpec: ${field} must be an array of strings`);
  }
  const bad = names.find((name) => !IDENTIFIER.test(name));
  if (bad !== undefined) {
    throw new RangeError(`TemplateExpressionSpec: ${field} has '${bad}', not an identifier`);
  }
}

/** A template with one tree per sub-expression and a value per parameter. */
export class TemplateExpression implements ScalarExpressionView {
  readonly components: Readonly<Record<string, ScalarNode>>;
  readonly parameters: Readonly<Record<string, readonly number[]>>;
  /** The whole expression over the data columns and the parameter elements (`p_1`). */
  readonly tree: ScalarNode;
  /** The template that this expression fills. */
  readonly spec: TemplateExpressionSpec;

  /**
   * @param spec - The template.
   * @param components - One tree per sub-expression over `#1`, `#2`, ..., or a
   *   {@link ComposableExpression}, whose arguments are taken in order.
   * @param parameters - Values of the parameter vectors.
   */
  constructor(
    spec: TemplateExpressionSpec,
    components: Readonly<Record<string, ScalarNode | ComposableExpression>>,
    parameters: Readonly<Record<string, readonly number[]>> = {}
  ) {
    this.spec = spec;
    const genotype = genotypeParts(spec.seed(components));
    this.components = Object.freeze(
      Object.fromEntries(spec.expressions.map((name, i) => [name, genotype[i]!]))
    );
    this.parameters = Object.freeze(
      Object.fromEntries(
        Object.entries(spec.parameters).map(([name, length]) => {
          const values = parameters[name];
          if (values === undefined || values.length !== length) {
            throw new RangeError(
              `TemplateExpression: parameters.${name} must have ${length} values, got ${values?.length ?? 0}`
            );
          }
          return [name, Object.freeze([...values])];
        })
      )
    );
    this.tree = spec.expand(this.components);
  }

  /**
   * The values on data columns by name. An undefined row is `NaN`.
   *
   * @throws RangeError when a column is missing or the lengths differ.
   */
  evaluate(columns: Readonly<Record<string, ArrayLike<number>>>): Float64Array {
    const { variables } = this.spec;
    const data = variables.map((name) => {
      const column = columns[name];
      if (column === undefined) {
        throw new RangeError(`TemplateExpression.evaluate: column '${name}' is missing`);
      }
      return column instanceof Float64Array ? column : Float64Array.from(column);
    });
    if (data.some((column) => column.length !== data[0]!.length)) {
      throw new RangeError('TemplateExpression.evaluate: columns have different lengths');
    }
    const batch = compileScalar(this.tree, {
      variables,
      parameters: this.spec.parameterNames,
      shareSubexpressions: true,
    }).evaluate(data, Float64Array.from(Object.values(this.parameters).flat()));
    return batch.values.map((value, i) => (batch.valid[i] === 1 ? value : Number.NaN));
  }

  /** One sub-expression as a function. */
  component(name: string): ComposableExpression {
    const tree = Object.hasOwn(this.components, name) ? this.components[name] : undefined;
    if (tree === undefined) {
      throw new RangeError(`TemplateExpression.component: no sub-expression '${name}'`);
    }
    return new ComposableExpression(tree, argumentSymbols(this.spec.arity[name]!));
  }

  /** The parts as `f = (#1 * 2); g = sin(#1); p = [0.5]`. */
  toString(): string {
    return [
      ...Object.entries(this.components).map(
        ([name, tree]) => `${name} = ${scalarToEquationString(tree)}`
      ),
      ...Object.entries(this.parameters).map(
        ([name, values]) => `${name} = [${values.join(', ')}]`
      ),
    ].join('; ');
  }
}

/**
 * Fixes the structure of the equation and lets the search evolve its parts. Each part
 * sees only the arguments that the structure gives it, so it can be forced to use a
 * subset of the columns.
 *
 * `grammar.maxSize` limits the sum of the sizes of the parts, and the complexity of a
 * result is that sum; the structure itself is free. A mutation changes one part, and a
 * crossover exchanges subtrees of the same part.
 *
 * @example
 * ```ts
 * import { TemplateExpressionSpec, runScalarSearch } from '@danielsimonjr/mathts-functions';
 * const spec = new TemplateExpressionSpec({
 *   expressions: ['f', 'g'],
 *   variables: ['x1', 'x2'],
 *   parameters: { p: 1 },
 *   combine: 'p[1] * sin(f(x1)) + g(x2)^2',
 * });
 * const x1 = Float64Array.of(0.1, 0.4, 0.9, 1.6);
 * const x2 = Float64Array.of(1, 3, 2, 5);
 * const result = await runScalarSearch(
 *   { variables: ['x1', 'x2'], columns: [x1, x2], observed: x1.map((x, i) => 2 * Math.sin(x) + x2[i]! ** 2) },
 *   { grammar: { variables: ['x1', 'x2'], literals: [1], binary: ['+', '*'], unary: [], maxSize: 6 },
 *     expressionSpec: spec, seed: 1, optimizeProbability: 1, maxEvaluations: 60 }
 * );
 * String(result.expressions?.at(-1)); // 'f = #1; g = #1; p = [2]'
 * ```
 */
export class TemplateExpressionSpec extends AbstractExpressionSpec {
  readonly kind = 'template';
  readonly expressions: readonly string[];
  readonly variables: readonly string[];
  /** Length of each parameter vector. */
  readonly parameters: Readonly<Record<string, number>>;
  /** Number of arguments of each sub-expression, read from the structure. */
  readonly arity: Readonly<Record<string, number>>;
  private readonly skeleton: TemplateSkeleton;

  constructor(definition: TemplateExpressionDefinition) {
    super();
    if (definition === null || typeof definition !== 'object') {
      throw new TypeError('TemplateExpressionSpec: expected an object');
    }
    const { expressions, variables, parameters = {}, combine } = definition;
    assertNames(expressions, 'expressions');
    assertNames(variables, 'variables');
    assertNames(Object.keys(parameters), 'parameters');
    if (expressions.length === 0) {
      throw new RangeError('TemplateExpressionSpec: expressions must not be empty');
    }
    const names = [...expressions, ...variables, ...Object.keys(parameters)];
    const duplicate = names.find((name, i) => names.indexOf(name) !== i);
    if (duplicate !== undefined) {
      throw new RangeError(`TemplateExpressionSpec: the name '${duplicate}' is used twice`);
    }
    for (const [name, length] of Object.entries(parameters)) {
      if (!Number.isInteger(length) || length < 1) {
        throw new RangeError(
          `TemplateExpressionSpec: parameters.${name} must be an integer >= 1, got ${String(length)}`
        );
      }
    }
    if (typeof combine !== 'string' && typeof combine !== 'function') {
      throw new TypeError('TemplateExpressionSpec: combine must be a string or a function');
    }
    this.expressions = Object.freeze([...expressions]);
    this.variables = Object.freeze([...variables]);
    this.parameters = Object.freeze({ ...parameters });
    const clash = this.parameterNames.find((name) => names.includes(name));
    if (clash !== undefined) {
      throw new RangeError(
        `TemplateExpressionSpec: '${clash}' is a parameter element and another name`
      );
    }
    this.skeleton = buildTemplateSkeleton(combine, expressions, variables, parameters);
    this.arity = Object.freeze({ ...this.skeleton.arity });
  }

  /** The fitted scalars: `p_1`, `p_2`, ... for the vector `p`. */
  override get parameterNames(): readonly string[] {
    return Object.entries(this.parameters).flatMap(([name, length]) =>
      Array.from({ length }, (_, i) => parameterElement(name, i + 1))
    );
  }

  /** The whole expression for one tree per sub-expression over `#1`, `#2`, ... */
  expand(components: Readonly<Record<string, ScalarNode>>): ScalarNode {
    return this.skeleton.expand(components);
  }

  /**
   * The sub-expressions as one node, for the `seeds` option of a search.
   *
   * @throws RangeError when a sub-expression is missing or uses an unknown symbol.
   */
  seed(components: Readonly<Record<string, ScalarNode | ComposableExpression>>): ScalarNode {
    return scalarTuple(
      this.expressions.map((name) => {
        const value = Object.hasOwn(components, name) ? components[name] : undefined;
        if (value === undefined) {
          throw new RangeError(`TemplateExpressionSpec: sub-expression '${name}' is missing`);
        }
        const symbols = argumentSymbols(this.arity[name]!);
        return value instanceof ComposableExpression
          ? value.compose(
              ...symbols.map((symbol): ScalarNode => ({ kind: 'symbol', name: symbol }))
            ).tree
          : value;
      })
    );
  }

  createGenotype(context: ExpressionSpecContext): ScalarGenotype {
    const { grammar, columns } = context;
    const missing = this.variables.find((name) => !grammar.variables.includes(name));
    if (missing !== undefined) {
      throw new RangeError(`TemplateExpressionSpec: no data column for variable '${missing}'`);
    }
    if (this.skeleton.differentiates) {
      const operators = [...grammar.binary, ...grammar.unary, ...(grammar.nary ?? [])];
      const bad = operators.find((name) => !hasSymbolicDerivative(name));
      if (bad !== undefined) {
        throw new RangeError(
          `TemplateExpressionSpec: the template differentiates a sub-expression, and operator '${bad}' has no symbolic derivative`
        );
      }
    }
    for (const { variable, length } of this.skeleton.categories) {
      const column = columns[grammar.variables.indexOf(variable)]!;
      const bad = column.find((value) => !Number.isInteger(value) || value < 1 || value > length);
      if (bad !== undefined) {
        throw new RangeError(
          `TemplateExpressionSpec: column '${variable}' selects a parameter and must hold integers in [1, ${length}], got ${bad}`
        );
      }
    }
    return new TemplateGenotype(this, context.parameterNames);
  }
}

/** Evolution of one tree per sub-expression. */
class TemplateGenotype implements ScalarGenotype {
  constructor(
    private readonly spec: TemplateExpressionSpec,
    private readonly searchParameters: readonly string[]
  ) {}

  private components(genotype: ScalarNode): Record<string, ScalarNode> {
    const parts = genotypeParts(genotype);
    if (parts.length !== this.spec.expressions.length) {
      throw new RangeError(
        `TemplateExpressionSpec: expected ${this.spec.expressions.length} sub-expressions, got ${parts.length}; build a seed with spec.seed({ ... })`
      );
    }
    return Object.fromEntries(this.spec.expressions.map((name, i) => [name, parts[i]!]));
  }

  /** The grammar of part `index`: its arguments instead of the data columns. */
  private partGrammar(grammar: ScalarGrammar, index: number, maxSize: number): ScalarGrammar {
    const { admit: _admit, admitMonotone: _monotone, ...rest } = grammar;
    const variables = argumentSymbols(this.spec.arity[this.spec.expressions[index]!]!);
    // A part without arguments is a constant, so it needs a number to start from.
    const literals =
      variables.length > 0 || (grammar.literals ?? []).length > 0 ? grammar.literals : [1];
    return { ...rest, variables, literals, maxSize };
  }

  expand(genotype: ScalarNode): ScalarNode {
    return this.spec.expand(this.components(genotype));
  }

  accepts(genotype: ScalarNode, grammar: ScalarGrammar): boolean {
    const parts = genotypeParts(genotype);
    return (
      parts.length === this.spec.expressions.length &&
      parts.reduce((sum, part) => sum + scalarSize(part), 0) <= grammar.maxSize &&
      parts.every((part, i) =>
        scalarGrammarAccepts(this.partGrammar(grammar, i, grammar.maxSize), part)
      )
    );
  }

  *enumerate(grammar: ScalarGrammar, limit: number): Generator<ScalarNode> {
    const count = this.spec.expressions.length;
    const room = grammar.maxSize - (count - 1);
    const pools = this.spec.expressions.map((_, i) => [
      ...enumerateScalars(this.partGrammar(grammar, i, room), { maxCandidates: limit }),
    ]);
    /** Every choice of one tree per pool whose positions add up to `total`. */
    const choices = function* (from: number, total: number): Generator<ScalarNode[]> {
      const pool = pools[from]!;
      if (from === count - 1) {
        if (total < pool.length) yield [pool[total]!];
        return;
      }
      for (let i = 0; i <= Math.min(total, pool.length - 1); i += 1) {
        for (const tail of choices(from + 1, total - i)) yield [pool[i]!, ...tail];
      }
    };
    const last = pools.reduce((sum, pool) => sum + pool.length - 1, 0);
    for (let total = 0; total <= last; total += 1) {
      for (const parts of choices(0, total)) {
        const genotype = scalarTuple(parts);
        if (this.accepts(genotype, grammar)) yield genotype;
      }
    }
  }

  mutate: ScalarGenotype['mutate'] = (operator, genotype, rng, context) => {
    const parts = genotypeParts(genotype);
    const index = rng.nextInt(parts.length);
    const others = parts.reduce((sum, part, i) => (i === index ? sum : sum + scalarSize(part)), 0);
    const next = operator(parts[index]!, rng, {
      ...context,
      grammar: this.partGrammar(context.grammar, index, context.grammar.maxSize - others),
    });
    return next === null ? null : scalarTuple(parts.map((part, i) => (i === index ? next : part)));
  };

  crossover: ScalarGenotype['crossover'] = (left, right, rng, context) => {
    const parts = genotypeParts(left);
    const index = rng.nextInt(parts.length);
    const others = parts.reduce((sum, part, i) => (i === index ? sum : sum + scalarSize(part)), 0);
    const next = crossoverSubtrees(parts[index]!, genotypeParts(right)[index]!, rng, {
      ...context,
      grammar: this.partGrammar(context.grammar, index, context.grammar.maxSize - others),
    });
    return next === null ? null : scalarTuple(parts.map((part, i) => (i === index ? next : part)));
  };

  complexity = tupleComplexity;
  map = mapTuple;

  view(genotype: ScalarNode, values: ArrayLike<number>): TemplateExpression {
    const parameters: Record<string, number[]> = {};
    for (const [name, length] of Object.entries(this.spec.parameters)) {
      parameters[name] = Array.from(
        { length },
        (_, i) => values[this.searchParameters.indexOf(parameterElement(name, i + 1))]!
      );
    }
    return new TemplateExpression(this.spec, this.components(genotype), parameters);
  }
}

/**
 * Shorthand for a template from its structure alone (SymbolicRegression.jl
 * `@template_spec`): the data columns are the parameters of the callback, or the
 * symbols of the text that are neither a sub-expression nor a parameter vector.
 *
 * @example
 * ```ts
 * import { templateSpec } from '@danielsimonjr/mathts-functions';
 * const spec = templateSpec(
 *   { expressions: ['f', 'g'], parameters: { p: 3 } },
 *   'p[class] * g(x1^2) + f(x1, x2)'
 * );
 * spec.variables; // ['class', 'x1', 'x2']
 * spec.arity; // { g: 1, f: 2 }
 * ```
 */
export function templateSpec(
  options: Pick<TemplateExpressionDefinition, 'expressions' | 'parameters'> & {
    readonly variables?: readonly string[];
  },
  combine: string | TemplateCombiner
): TemplateExpressionSpec {
  const { expressions, parameters = {}, variables } = options;
  if (variables !== undefined) {
    return new TemplateExpressionSpec({ expressions, parameters, variables, combine });
  }
  if (typeof combine !== 'string') {
    throw new RangeError('templateSpec: list the variables when combine is a function');
  }
  const taken = new Set([...expressions, ...Object.keys(parameters)]);
  const names = new Set<string>();
  // A name before `=` is a local value of the template.
  for (const match of combine.matchAll(/([A-Za-z_]\w*)\s*=(?!=)/g)) taken.add(match[1]!);
  for (const match of combine.matchAll(/(?<![\w.])[A-Za-z_]\w*(?!\w|\s*\()/g)) {
    if (!taken.has(match[0])) names.add(match[0]);
  }
  return new TemplateExpressionSpec({ expressions, parameters, variables: [...names], combine });
}
