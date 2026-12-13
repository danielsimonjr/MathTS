/**
 * The symbolic algebra of mathjs 15.3.0 for compat (#1790, #1846): `simplify`,
 * `simplifyConstant`, `simplifyCore`, `resolve`, `derivative`, `rationalize`,
 * `symbolicEqual` and `leafCount`.
 *
 * The algorithms are those of `@danielsimonjr/mathts-functions`, which hold the
 * mathjs rule list and traversal order. This module builds them a second time,
 * per compat instance, so that every dependency is the one mathjs would hand
 * them:
 *
 * - `simplify` is the rule list alone (`createRuleListSimplify`), without the
 *   canonical forms that the native function adds to the default rules, and
 *   `rationalize` is the rule engine alone (`createRuleEngineRationalize`),
 *   without the exact polynomial reader: its text, its rounding and its
 *   errors are those of the rule list;
 * - a constant is folded with the functions of the compat instance, which
 *   reject a `Fraction` where mathjs does, so the fold falls back to numbers at
 *   the same places and gives the same digits;
 * - a string is parsed by the parser of the instance, which reads numbers as
 *   its `number` config says.
 *
 * What mathjs reports differently from the native functions (the type list of a
 * typed-function error, a throw on input that the native function accepts) is
 * translated here as well.
 */
import { withTypedSurface } from '../function-metadata.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { isNode } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { createMathjsSymbolicEqual } from '../parity/mathjs-parity-1585.js';

type SymbolicFn = (...args: unknown[]) => unknown;

/** What one compat instance gives to its symbolic algebra. */
export interface SymbolicAlgebraSource {
  /** The live config object of the instance. */
  config: { number?: string };
  /** A member of the finished instance, read at call time. */
  member(name: string): unknown;
  /**
   * Give a node of a result what the parser of the instance gives a parsed node: its `toTex`,
   * and its text under a Fraction config. Returns the node to hand out.
   */
  finishNode(node: object): object;
}

/** The symbolic functions of one compat instance. */
export interface SymbolicAlgebra {
  /** Link the engine to the final public function, which owns the writable rules property. */
  bindRules(owner: object): void;
  simplify: SymbolicFn;
  simplifyConstant: SymbolicFn;
  /** `simplifyConstant` as mathjs creates it before its parser: a string is a type error. */
  simplifyConstantOfNodes: SymbolicFn;
  simplifyCore: SymbolicFn;
  resolve: SymbolicFn;
  derivative: SymbolicFn;
  rationalize: SymbolicFn;
  symbolicEqual: SymbolicFn;
  leafCount: SymbolicFn;
}

const bridge = factory_compatBridge;

/** The instance functions that the native factories call. */
const INSTANCE_DEPENDENCIES = [
  'equal',
  'isZero',
  'add',
  'subtract',
  'multiply',
  'divide',
  'pow',
  'numeric',
  'matrix',
  'fraction',
  'bignumber',
  'isBounded',
] as const;

/** The identifier of mathjs: a letter, then letters and digits. */
const MATHJS_IDENTIFIER = /^\p{L}[\p{L}\d]*$/u;

function isMatrixLike(value: unknown): value is {
  map(callback: (entry: unknown) => unknown): unknown;
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { isMatrix?: unknown }).isMatrix === true &&
    typeof (value as { map?: unknown }).map === 'function'
  );
}

/**
 * Finish each node tree of a result: a node, an array or matrix of nodes, or the detailed
 * result of `rationalize` ({ expression, numerator, denominator, ... }).
 */
function finishResult(value: unknown, finish: (node: object) => object): unknown {
  if (Array.isArray(value)) return value.map((entry) => finishResult(entry, finish));
  if (isMatrixLike(value)) return value.map((entry) => finishResult(entry, finish));
  if (typeof value !== 'object' || value === null) return value;
  if (isNode(value)) return finish(value);
  if (Object.getPrototypeOf(value) === Object.prototype) {
    const detailed = value as Record<string, unknown>;
    for (const [key, entry] of Object.entries(detailed)) {
      if (typeof entry === 'object' && entry !== null && isNode(entry)) {
        detailed[key] = finish(entry);
      }
    }
  }
  return value;
}

interface LeafNode {
  forEach(callback: (child: LeafNode) => void): void;
}

/** The number of leaves of a tree: a node without children counts one. */
function countLeaves(node: LeafNode): number {
  let count = 0;
  node.forEach((child) => {
    count += countLeaves(child);
  });
  return count || 1;
}

/** Copy the own properties of a function (`rules`, the contexts, `signatures`) to its wrapper. */
/**
 * Build the symbolic algebra of one compat instance.
 *
 * @param source - The config, the members and the node finisher of the instance.
 * @returns The functions, with the statics of `simplify` (`rules` and the contexts).
 */
export function createSymbolicAlgebra(source: SymbolicAlgebraSource): SymbolicAlgebra {
  const late =
    (name: string): SymbolicFn =>
    (...args: unknown[]) =>
      (source.member(name) as SymbolicFn)(...args);
  // A function is folded with what an expression of the instance calls: the transform of the
  // function when it has one, else the member. `or`, `and`, `bitAnd`, `bitOr`, `nullish`, `map`,
  // `filter` and `forEach` have a transform that takes raw arguments, and mathjs does not fold
  // a call of those; `subset`, `range`, `index` and the others take one-based indices there.
  const expressionFunction = (name: string): unknown => {
    const layers = source.member('expression') as
      { transform?: Record<string, unknown> } | undefined;
    const transform = layers?.transform;
    return transform !== undefined && Object.hasOwn(transform, name)
      ? transform[name]
      : source.member(name);
  };
  const mathWithTransform = new Proxy(
    {},
    {
      get: (_target, name) => (typeof name === 'string' ? expressionFunction(name) : undefined),
      has: (_target, name) => typeof name === 'string' && expressionFunction(name) !== undefined,
    }
  );
  type Scoped<F extends (deps: never) => unknown> = Parameters<F>[0];
  const factories = bridge.compatFactoryExports();
  const scope: Record<string, unknown> = {
    ...(mathFunctions as Record<string, unknown>),
    ...bridge.constructors,
    config: source.config,
    mathWithTransform,
  };
  // The typed universe of mathjs: its type order is the order in which an error lists the
  // expected types, and it converts a boolean to a string.
  scope.typed = factories.createTyped(scope as Scoped<typeof factories.createTyped>);
  // mathjs tests its `identifier` type with `isString && regex.test(value)`, where `isString`
  // is the function and not a call, so every value whose text is an identifier passes:
  // `undefined`, `null`, `true`, the node of a symbol. No signature takes an identifier, but a
  // type error lists every type of the offending argument, and mathjs lists `identifier` there.
  (scope.typed as { _findType(name: string): { test: (value: unknown) => boolean } })._findType(
    'identifier'
  ).test = (value) => MATHJS_IDENTIFIER.test(value as string);
  for (const name of INSTANCE_DEPENDENCIES) scope[name] = late(name);
  // The factories parse their own text with the native parser: the rule strings (about a hundred
  // per `simplify` call) and number literals. The parser of the instance also prepares each
  // tree for `toTex` and `compile`, which a rule does not need. A string argument of the
  // caller is read by the parser of the instance (see the conversion below).
  scope.parse = mathFunctions.parse;
  // mathjs adds the conversion from a string to a node when it creates `parse`. A typed function
  // sees the conversions that exist at its creation, so one that is created before `parse`
  // rejects a string. Of the symbolic functions only `simplifyConstant` does not depend on
  // `parse`: the named function of mathjs is created before it and throws on a string, while
  // the function of an instance accepts one once the instance has loaded its parser.
  const createSimplifyConstant = (): SymbolicFn =>
    factories.createReferenceSimplifyConstant(
      scope as Scoped<typeof factories.createReferenceSimplifyConstant>
    ) as SymbolicFn;
  const simplifyConstantOfNodes = createSimplifyConstant();
  (scope.typed as { addConversion(conversion: Record<string, unknown>): void }).addConversion({
    from: 'string',
    to: 'Node',
    convert: late('parse'),
  });
  const simplifyConstant = createSimplifyConstant();
  scope.simplifyConstant = simplifyConstant;
  const simplifyCore = factories.createSimplifyCore(
    scope as Scoped<typeof factories.createSimplifyCore>
  ) as SymbolicFn;
  scope.simplifyCore = simplifyCore;
  const resolve = factories.createResolve(
    scope as Scoped<typeof factories.createResolve>
  ) as SymbolicFn;
  scope.resolve = resolve;
  const simplify = factories.createRuleListSimplify(
    scope as Scoped<typeof factories.createRuleListSimplify>
  ) as SymbolicFn;
  scope.simplify = simplify;
  const derivative = factories.createDerivative(
    scope as Scoped<typeof factories.createDerivative>
  ) as SymbolicFn;
  const rationalize = factories.createRuleEngineRationalize(
    scope as Scoped<typeof factories.createRuleEngineRationalize>
  ) as SymbolicFn;
  // mathjs compares by `simplify` alone: the native function also proves polynomial identities.
  const symbolicEqual = createMathjsSymbolicEqual({
    typed: scope.typed as Parameters<typeof createMathjsSymbolicEqual>[0]['typed'],
    simplify,
  }) as SymbolicFn;

  // mathjs declares `leafCount` for a node alone: a string arrives through the conversion.
  const leafCount = (
    scope.typed as (name: string, signatures: Record<string, (node: LeafNode) => number>) => unknown
  )('leafCount', { Node: countLeaves }) as SymbolicFn;

  const surfaced = (fn: SymbolicFn): SymbolicFn =>
    withTypedSurface((...args: unknown[]) => {
      const result = fn(...args);
      return finishResult(result, source.finishNode);
    }, fn);

  return {
    bindRules(owner) {
      Object.defineProperty(simplify, 'rules', { get: () => (owner as { rules: unknown }).rules });
    },
    simplify: surfaced(simplify),
    simplifyConstant: surfaced(simplifyConstant),
    simplifyConstantOfNodes: surfaced(simplifyConstantOfNodes),
    simplifyCore: surfaced(simplifyCore),
    resolve: surfaced(resolve),
    derivative: surfaced(derivative),
    rationalize: surfaced(rationalize),
    symbolicEqual: surfaced(symbolicEqual),
    leafCount: surfaced(leafCount),
  };
}

/** A compat instance, mapped to the `simplifyConstant` that mathjs creates before the parser. */
const nodesOnlyVariants = new WeakMap<object, SymbolicFn>();

/**
 * Record the string-rejecting `simplifyConstant` of an instance.
 *
 * @param instance - The compat instance.
 * @param ofNodes - The variant that was created before the string conversion.
 */
export function registerNodesOnlySimplifyConstant(instance: object, ofNodes: SymbolicFn): void {
  nodesOnlyVariants.set(instance, ofNodes);
}

/**
 * The string-rejecting `simplifyConstant` of an instance: the named function of mathjs 15.3.0,
 * which is created before `parse` and has no conversion from a string.
 *
 * @param instance - The compat instance.
 * @returns The variant, or the `simplifyConstant` member when the instance recorded none.
 */
export function nodesOnlySimplifyConstant(instance: Record<string, unknown>): SymbolicFn {
  return nodesOnlyVariants.get(instance) ?? (instance.simplifyConstant as SymbolicFn);
}
