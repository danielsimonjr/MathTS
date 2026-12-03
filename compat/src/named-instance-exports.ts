import { createCompatRandomSources } from './compat-random-sources.js';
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
import mathjsDocs1530 from './compat-embedded-docs.js';
import { parser as functionsParser } from '@danielsimonjr/mathts-functions';
import { createChain } from './chain-create.js';
import { createCompatInstance, all, type MathInstance } from './instance-core.js';
import type { BoundInstanceConfig } from './compat-types.js';
export { moduleDefaults } from './named-compat-defaults.js';
import { moduleDefaults } from './named-compat-defaults.js';
import { instanceSymbols } from './instance-symbols.js';
import { setFunctionMetadata } from './function-metadata.js';
import { arityDescriptor, NEW_OPERATOR_MESSAGE } from './constructors-without-new.js';
import { defaultInstanceClass } from './default-instance-class.js';

let defaultInstance: Record<string, unknown> | undefined;

function getDefaultInstance(): Record<string, unknown> {
  return (defaultInstance ??= createCompatInstance(all, moduleDefaults) as unknown as Record<
    string,
    unknown
  >);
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
  return {
    [name](_input: unknown, _options: unknown) {
      return (getDefaultInstance()[name] as (...args: unknown[]) => unknown)(...arguments);
    },
  }[name];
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
const defaultParse = /* #__PURE__ */ new Proxy(mathFunctions.parse, {
  get(target, key, receiver) {
    if (key === 'length') return arityDescriptor(target, key)?.value;
    return typeof key === 'string' && key.startsWith('is')
      ? Reflect.get(getDefaultInstance().parse as object, key)
      : Reflect.get(target, key, receiver);
  },
  getOwnPropertyDescriptor: arityDescriptor,
  apply: (_target, receiver, args) =>
    Reflect.apply(getDefaultInstance().parse as (...args: unknown[]) => unknown, receiver, args),
}) as typeof mathFunctions.parse;

type CompatParser = ReturnType<typeof functionsParser>;

/**
 * Stateful expression parser of the default compatibility instance. The class of that
 * instance is built on first use, so this is a forwarding stand-in: `prototype`,
 * `fromJSON` and construction are the instance's own, and a call without `new` throws
 * the mathjs 15.3.0 SyntaxError (#1774).
 */
export const Parser = /* #__PURE__ */ new Proxy(
  function Parser(): void {} as unknown as { new (): CompatParser },
  {
    /** A call without `new` throws the mathjs SyntaxError. */
    apply(): never {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
    /** `new Parser()` constructs the Parser of the default instance. */
    construct(_target, args): object {
      const Default = getDefaultInstance().Parser as new (...a: unknown[]) => object;
      return new Default(...args);
    },
    /** `prototype` and `fromJSON` are those of the Parser of the default instance. */
    get(target, key, receiver): unknown {
      if (key === 'prototype' || key === 'fromJSON') {
        return Reflect.get(getDefaultInstance().Parser as object, key);
      }
      return Reflect.get(target, key, receiver);
    },
  }
);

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

const namedRandomSources = /* #__PURE__ */ createCompatRandomSources(moduleDefaults, undefined);
type NamedRandomSources = ReturnType<
  typeof mathFunctions.factory_compatBridge.createCompatRandomSources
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

export * from './instance-shared-overrides.js';

/** Embedded documentation — byte-identical to mathjs 15.3.0 `create(all).docs` (#G12 F5). */
export const docs = mathjsDocs1530 as Record<string, unknown>;

export { compatReplacer as replacer } from './serialization.js';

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

/**
 * Documentation of a function or constant, from the default compatibility instance: its
 * examples run through the `evaluate` of that instance, as in mathjs.
 */
export const help = function help(search: unknown, _options: unknown) {
  const instanceHelp = getDefaultInstance().help as (...a: unknown[]) => unknown;
  try {
    return instanceHelp(...arguments);
  } catch (error) {
    // A named function is not the function object of the default instance: mathjs finds
    // a function by identity in its namespace, so look the named one up by its name.
    if (arguments.length === 1 && typeof search === 'function' && search.name !== '') {
      try {
        return instanceHelp(search.name);
      } catch {
        throw error;
      }
    }
    throw error;
  }
} as typeof mathFunctions.help;

type Symbols = typeof instanceSymbols;

/**
 * A class of the default compatibility instance as a named export. The instance is
 * created on first use, so the export is a forwarding stand-in: construction, statics,
 * `prototype` (so `instanceof` and `extends`) and a call without `new` all reach the
 * class of the instance.
 *
 * @param name - The class name on the instance, such as `ConstantNode`.
 * @returns The stand-in, typed as the class.
 */
// The expression node classes. Those of an instance evaluate in the scope of that
// instance, under the mathjs policy; the named ones are those of the default instance.
export const Node: Symbols['Node'] = /* #__PURE__ */ defaultInstanceClass(
  'Node',
  getDefaultInstance
);
export const AccessorNode: Symbols['AccessorNode'] = /* #__PURE__ */ defaultInstanceClass(
  'AccessorNode',
  getDefaultInstance
);
export const ArrayNode: Symbols['ArrayNode'] = /* #__PURE__ */ defaultInstanceClass(
  'ArrayNode',
  getDefaultInstance
);
export const AssignmentNode: Symbols['AssignmentNode'] = /* #__PURE__ */ defaultInstanceClass(
  'AssignmentNode',
  getDefaultInstance
);
export const BlockNode: Symbols['BlockNode'] = /* #__PURE__ */ defaultInstanceClass(
  'BlockNode',
  getDefaultInstance
);
export const ConditionalNode: Symbols['ConditionalNode'] = /* #__PURE__ */ defaultInstanceClass(
  'ConditionalNode',
  getDefaultInstance
);
export const ConstantNode: Symbols['ConstantNode'] = /* #__PURE__ */ defaultInstanceClass(
  'ConstantNode',
  getDefaultInstance
);
export const FunctionAssignmentNode: Symbols['FunctionAssignmentNode'] =
  /* #__PURE__ */ defaultInstanceClass('FunctionAssignmentNode', getDefaultInstance);
export const FunctionNode: Symbols['FunctionNode'] = /* #__PURE__ */ defaultInstanceClass(
  'FunctionNode',
  getDefaultInstance
);
export const IndexNode: Symbols['IndexNode'] = /* #__PURE__ */ defaultInstanceClass(
  'IndexNode',
  getDefaultInstance
);
export const ObjectNode: Symbols['ObjectNode'] = /* #__PURE__ */ defaultInstanceClass(
  'ObjectNode',
  getDefaultInstance
);
export const OperatorNode: Symbols['OperatorNode'] = /* #__PURE__ */ defaultInstanceClass(
  'OperatorNode',
  getDefaultInstance
);
export const ParenthesisNode: Symbols['ParenthesisNode'] = /* #__PURE__ */ defaultInstanceClass(
  'ParenthesisNode',
  getDefaultInstance
);
export const RangeNode: Symbols['RangeNode'] = /* #__PURE__ */ defaultInstanceClass(
  'RangeNode',
  getDefaultInstance
);
export const RelationalNode: Symbols['RelationalNode'] = /* #__PURE__ */ defaultInstanceClass(
  'RelationalNode',
  getDefaultInstance
);
export const SymbolNode: Symbols['SymbolNode'] = /* #__PURE__ */ defaultInstanceClass(
  'SymbolNode',
  getDefaultInstance
);

export * from './native-factory-exports.js';
export * from './constant-factory-exports.js';
export * from './named-physical-constants.generated.js';

const defaultTyped: typeof mathTyped & { isTypedFunction: (value: unknown) => boolean } =
  /* #__PURE__ */ mathFunctions.factory_compatBridge.createCompatTyped();
export { defaultTyped as typed };
