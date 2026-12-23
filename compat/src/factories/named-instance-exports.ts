import type {
  CompatAccessorNode,
  CompatAssignmentNode,
  CompatBlockNode,
  CompatConditionalNode,
  CompatFunctionAssignmentNode,
  CompatFunctionNode,
  CompatRelationalNode,
  CompatIndexNode,
  CompatObjectNode,
  CompatArrayNode,
  CompatConstantNode,
  CompatOperatorNode,
  CompatParenthesisNode,
  CompatRangeNode,
  CompatSymbolNode,
  ConstantValue,
  CompatParser,
  MathNode,
  OperatorNodeMap,
  OperatorNodeFn,
} from '../types/expression-types.js';
import { createCompatRandomSources } from '../dispatch/compat-random-sources.js';
/**
 * The compat default-instance wrappers and the named parity wrappers, with
 * their re-export surface.
 *
 * These definitions lived inside `src/index.ts`. That file is where every
 * parallel PR used to add a wrapper, a default-instance binding or a function
 * re-export, so concurrent PRs kept conflicting on its lines. The definitions
 * live here now; `src/index.ts` only re-exports them. Add a new wrapper group
 * as its own file under `src/` and re-export it from `src/index.ts`.
 *
 * The named wrappers use the instance core lazily on first use.
 *
 * @packageDocumentation
 */
import type { mathTyped } from '@danielsimonjr/mathts-core';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import compatDocs1530 from '../help/compat-embedded-docs.js';
import { createChain } from '../instance/chain-create.js';
import { createCompatInstance, all, type MathInstance } from '../instance/instance-core.js';
import type { BoundInstanceConfig } from '../types/compat-types.js';
export { moduleDefaults } from './named-compat-defaults.js';
import { moduleDefaults } from './named-compat-defaults.js';
import { instanceSymbols } from '../instance/instance-symbols.js';
import { setFunctionMetadata, withLazyTypedSurface } from '../function-metadata.js';
import { withCompatTypedArity, installBigintConversions } from '../dispatch/compat-typed-arity.js';
import { arityDescriptor } from '../instance/constructors-without-new.js';
import { namedMatrixOwners } from './named-matrix-constructors.js';
import type { CompatMatrixCtors } from '../matrix/compat-matrix-promotion.js';
import { defaultInstanceClass } from '../instance/default-instance-class.js';

let defaultInstance: Record<string, unknown> | undefined;
const namedClassOwners = new Map<string, unknown>();
const defaultClassTargets: Record<string, unknown> = Object.create(null);

/** Read the configuration for MathJS-compatible named imports. */
const defaultConfigReader = /* #__PURE__ */ Object.assign(
  function config(settings?: Partial<BoundInstanceConfig>) {
    if (settings) {
      throw new Error(
        'The global config is readonly. \n' +
          'Please create a mathjs instance if you want to change the default configuration. \n' +
          'Example:\n\n' +
          "  import { create, all } from 'mathjs';\n" +
          '  const mathjs = create(all);\n' +
          "  mathjs.config({ number: 'BigNumber' });\n"
      );
    }
    return moduleDefaults;
  },
  moduleDefaults,
  {
    MATRIX_OPTIONS: ['Matrix', 'Array'],
    NUMBER_OPTIONS: ['number', 'BigNumber', 'bigint', 'Fraction'],
  }
);

function getDefaultInstance(): Record<string, unknown> {
  if (defaultInstance) return defaultInstance;
  // Every caller of the named exports shares this instance. Its `config` is the read-only
  // reader, as in the MathJS default namespace, so that an expression evaluated here cannot
  // change the settings of every later caller.
  defaultInstance = createCompatInstance(
    all,
    moduleDefaults,
    false,
    namedMatrixOwners as Pick<CompatMatrixCtors, 'DenseMatrix' | 'SparseMatrix'>,
    instanceSymbols.ResultSet,
    instanceSymbols.BigNumber,
    defaultConfigReader
  ) as Record<string, unknown>;
  // The reviver reads Chain from its instance. Use the same owner as the named exports.
  defaultInstance.Chain = defaultChainConstructor;
  defaultInstance.chain = defaultChain;
  for (const [name, owner] of namedClassOwners) {
    const target = defaultInstance[name] as { prototype: { constructor: unknown } };
    defaultClassTargets[name] = target;
    target.prototype.constructor = owner;
    defaultInstance[name] = owner;
  }
  return defaultInstance;
}

/**
 * The default compatibility instance, which is created on first use.
 *
 * @returns The instance that the named functions share.
 */
export function defaultInstanceObject(): Record<string, unknown> {
  return getDefaultInstance();
}

/**
 * Read a member of the default compatibility instance, which is created on first use.
 *
 * @param name - The member name, such as `subtract`.
 * @returns The member; `undefined` when the instance has none of that name.
 */
export function defaultInstanceMember(name: string): unknown {
  return Reflect.get(getDefaultInstance(), name);
}

function forwardExpression(
  name:
    'evaluate' | 'evaluateWithOptions' | 'compile' | 'compileExpr' | 'parser' | 'parserWithOptions'
) {
  const forward = {
    [name](_input: unknown, _options: unknown) {
      return (getDefaultInstance()[name] as (...args: unknown[]) => unknown)(...arguments);
    },
  }[name];
  if (name === 'evaluate' || name === 'compile' || name === 'parser') {
    return withLazyTypedSurface(forward, () => getDefaultInstance()[name] as object);
  }
  return forward;
}

/** Evaluate an expression or a collection in the default compatibility instance. */
const evaluate = /* #__PURE__ */ forwardExpression('evaluate') as MathInstance['evaluate'];

/** Evaluate with an explicit policy on the default compatibility instance. */
export const evaluateWithOptions = /* #__PURE__ */ forwardExpression(
  'evaluateWithOptions'
) as MathInstance['evaluateWithOptions'];

/** Compile an expression or a collection in the default compatibility instance. */
const compile = /* #__PURE__ */ forwardExpression('compile') as MathInstance['compile'];

/** Compile with explicit policy options on the default compatibility instance. */
export const namedCompileExpr = /* #__PURE__ */ forwardExpression(
  'compileExpr'
) as MathInstance['compileExpr'];

/** Parse an expression into a mathjs-compatible syntax tree. */
const defaultParse: MathInstance['parse'] = /* #__PURE__ */ new Proxy(mathFunctions.parse, {
  get(target, key, receiver) {
    if (key === 'length') return arityDescriptor(target, key)?.value;
    return key === 'signatures' ||
      key === '_typedFunctionData' ||
      (typeof key === 'string' && key.startsWith('is'))
      ? Reflect.get(getDefaultInstance().parse as object, key)
      : Reflect.get(target, key, receiver);
  },
  getOwnPropertyDescriptor(target, key) {
    return key === 'signatures' || key === '_typedFunctionData'
      ? Reflect.getOwnPropertyDescriptor(getDefaultInstance().parse as object, key)
      : arityDescriptor(target, key);
  },
  apply: (_target, receiver, args) =>
    Reflect.apply(getDefaultInstance().parse as (...args: unknown[]) => unknown, receiver, args),
}) as MathInstance['parse'];

/** Stateful MathJS expression parser returned by parser() and new Parser(). */
export type Parser = CompatParser;

/** Stateful expression parser class of the named compatibility surface. */
export const Parser: { new (): CompatParser } = /* #__PURE__ */ namedClass('Parser');

/** Create a stateful default-instance parser with explicit policy options. */
export const parserWithOptions = /* #__PURE__ */ forwardExpression(
  'parserWithOptions'
) as MathInstance['parserWithOptions'];

/** Create a compatibility parser with its own retained scope. */
const parser = /* #__PURE__ */ forwardExpression('parser') as () => CompatParser;

const defaultChainApi = /* #__PURE__ */ createChain(
  /* #__PURE__ */ new Proxy<Record<string, unknown>>(
    {},
    {
      get(_target, property) {
        return Reflect.get(getDefaultInstance(), property);
      },
    }
  )
);

/** Start a fluent chain using the default compatibility instance. */
const defaultChain = /* #__PURE__ */ (() => defaultChainApi.chain)();

/** Chain constructor that uses the default compatibility instance. */
const defaultChainConstructor = /* #__PURE__ */ (() => defaultChainApi.Chain)();

export {
  defaultChainConstructor as Chain,
  defaultChain as chain,
  compile,
  evaluate,
  defaultParse as parse,
  parser,
};

const namedRandomSources = /* #__PURE__ */ createCompatRandomSources(moduleDefaults, undefined);
type NamedRandomSources = ReturnType<
  typeof internalFactories.factory_compatBridge.createCompatRandomSources
>;

const defaultRandom: ReturnType<NamedRandomSources['random']> = /* #__PURE__ */ setFunctionMetadata(
  /* #__PURE__ */ namedRandomSources.random(),
  'length',
  2
);
const defaultRandomInt: ReturnType<NamedRandomSources['randomInt']> =
  /* #__PURE__ */ namedRandomSources.randomInt();
const defaultPickRandom: ReturnType<NamedRandomSources['pickRandom']> =
  /* #__PURE__ */ namedRandomSources.pickRandom();

export {
  defaultConfigReader as config,
  defaultPickRandom as pickRandom,
  defaultRandom as random,
  defaultRandomInt as randomInt,
};

export * from '../instance/instance-shared-overrides.js';

/** Embedded documentation — byte-identical to mathjs 15.3.0 `create(all).docs` (#G12 F5). */
export const docs = compatDocs1530 as Record<string, unknown>;

export { compatReplacer as replacer } from '../serialization/serialization.js';

/**
 * Restore a value from its JSON form with the classes of the default compatibility
 * instance: a revived node, parser or unit is the one that instance would have made.
 *
 * @param key - The property name that `JSON.parse` passes.
 * @param value - The parsed value.
 * @returns The restored value, or `value` when it carries no type tag.
 */
export function reviver(key: string, value: unknown): unknown {
  return (getDefaultInstance().reviver as (k: string, v: unknown) => unknown)(key, value);
}

type Symbols = typeof instanceSymbols & { Parser: { new (): CompatParser } };

/**
 * A class of the default compatibility instance as a named export. The instance is
 * created on first use, so the export is a forwarding stand-in: construction, statics,
 * `prototype` (so `instanceof` and `extends`) and a call without `new` all reach the
 * class of the instance.
 *
 * @param name - The class name on the instance, such as `ConstantNode`.
 * @param astSuperclass - The public superclass to install on a named AST stand-in, or null for Node itself.
 * @returns The stand-in, typed as the class.
 */
function namedClass<K extends keyof Symbols>(name: K, astSuperclass?: object | null): Symbols[K] {
  const owner = defaultInstanceClass<Symbols[K]>(
    name,
    () => {
      getDefaultInstance();
      return defaultClassTargets;
    },
    astSuperclass
  );
  namedClassOwners.set(name, owner);
  return owner;
}

// The expression node classes. Those of an instance evaluate in the scope of that
// instance, under the mathjs policy; the named ones are those of the default instance.
export const Node: Symbols['Node'] = /* #__PURE__ */ namedClass('Node', null);

function namedAstClass<K extends keyof Symbols>(name: K): Symbols[K] {
  return namedClass(name, Node);
}
/** A property or subset access on an expression. */
export type AccessorNode<T extends MathNode = MathNode> = CompatAccessorNode<T>;
export const AccessorNode: Symbols['AccessorNode'] = /* #__PURE__ */ namedAstClass('AccessorNode');
/** A MathJS-compatible array expression with ordered child nodes. */
export type ArrayNode<TItems extends MathNode[] = MathNode[]> = CompatArrayNode<TItems>;
export const ArrayNode: Symbols['ArrayNode'] = /* #__PURE__ */ namedAstClass('ArrayNode');
/** An assignment with its target and assigned expression. */
export type AssignmentNode<T extends MathNode = MathNode> = CompatAssignmentNode<T>;
export const AssignmentNode: Symbols['AssignmentNode'] =
  /* #__PURE__ */ namedAstClass('AssignmentNode');
/** A sequence of expressions and their visibility flags. */
export type BlockNode<T extends MathNode = MathNode> = CompatBlockNode<T>;
export const BlockNode: Symbols['BlockNode'] = /* #__PURE__ */ namedAstClass('BlockNode');
/** A conditional expression with its two result branches. */
export type ConditionalNode<
  C extends MathNode = MathNode,
  Y extends MathNode = MathNode,
  N extends MathNode = MathNode,
> = CompatConditionalNode<C, Y, N>;
export const ConditionalNode: Symbols['ConditionalNode'] =
  /* #__PURE__ */ namedAstClass('ConditionalNode');
/** A MathJS-compatible constant expression node. */
export type ConstantNode<T extends ConstantValue = number> = CompatConstantNode<T>;
export const ConstantNode: Symbols['ConstantNode'] = /* #__PURE__ */ namedAstClass('ConstantNode');
/** A function definition with its expression body. */
export type FunctionAssignmentNode<T extends MathNode = MathNode> = CompatFunctionAssignmentNode<T>;
export const FunctionAssignmentNode: Symbols['FunctionAssignmentNode'] =
  /* #__PURE__ */ namedAstClass('FunctionAssignmentNode');
/** A function call with its callee and argument expressions. */
export type FunctionNode<
  TFn = CompatSymbolNode,
  TArgs extends MathNode[] = MathNode[],
> = CompatFunctionNode<TFn, TArgs>;
export const FunctionNode: Symbols['FunctionNode'] = /* #__PURE__ */ namedAstClass('FunctionNode');
/** The dimension expressions used for indexing. */
export type IndexNode<T extends MathNode[] = MathNode[]> = CompatIndexNode<T>;
export const IndexNode: Symbols['IndexNode'] = /* #__PURE__ */ namedAstClass('IndexNode');
/** An object literal with expression-valued properties. */
export type ObjectNode<T extends Record<string, MathNode> = Record<string, MathNode>> =
  CompatObjectNode<T>;
export const ObjectNode: Symbols['ObjectNode'] = /* #__PURE__ */ namedAstClass('ObjectNode');
/** A MathJS-compatible operator expression node. */
export type OperatorNode<
  TOp extends OperatorNodeMap[TFn] = never,
  TFn extends OperatorNodeFn = never,
  TArgs extends MathNode[] = MathNode[],
> = CompatOperatorNode<TOp, TFn, TArgs>;
export const OperatorNode: Symbols['OperatorNode'] = /* #__PURE__ */ namedAstClass('OperatorNode');
/** A MathJS-compatible parenthesized expression. */
export type ParenthesisNode<TContent extends MathNode = MathNode> = CompatParenthesisNode<TContent>;
export const ParenthesisNode: Symbols['ParenthesisNode'] =
  /* #__PURE__ */ namedAstClass('ParenthesisNode');
/** A MathJS-compatible range expression. */
export type RangeNode<
  TStart extends MathNode = MathNode,
  TEnd extends MathNode = MathNode,
  TStep extends MathNode = MathNode,
> = CompatRangeNode<TStart, TEnd, TStep>;
export const RangeNode: Symbols['RangeNode'] = /* #__PURE__ */ namedAstClass('RangeNode');
/** A chain of comparisons between parameter expressions. */
export type RelationalNode<TParams extends MathNode[] = MathNode[]> = CompatRelationalNode<TParams>;
export const RelationalNode: Symbols['RelationalNode'] =
  /* #__PURE__ */ namedAstClass('RelationalNode');
/** A MathJS-compatible symbol expression node. */
export type SymbolNode = CompatSymbolNode;
export const SymbolNode: Symbols['SymbolNode'] = /* #__PURE__ */ namedAstClass('SymbolNode');

/** A documentation object returned by `help`. */
export type namedHelpClass = InstanceType<typeof mathFunctions.Help>;
export const namedHelpClass: typeof mathFunctions.Help = /* #__PURE__ */ namedClass('Help');

/** The named default-instance Unit constructor used by the named surface. */
export const namedUnitClass: typeof instanceSymbols.Unit = /* #__PURE__ */ namedClass('Unit');

export * from './native-factory-exports.js';
export * from './constant-factory-exports.js';
export * from '../units/named-physical-constants.generated.js';

const defaultTyped: typeof mathTyped & { isTypedFunction: (value: unknown) => boolean } =
  /* #__PURE__ */ withCompatTypedArity(
    installBigintConversions(
      internalFactories.factory_compatBridge.createCompatTyped(),
      instanceSymbols.BigNumber
    )
  );
export { defaultTyped as typed };
