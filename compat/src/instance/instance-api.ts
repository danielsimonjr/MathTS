import { NEW_OPERATOR_MESSAGE } from './constructors-without-new.js';
import { defineLazyTypedSurface, setFunctionMetadata } from '../function-metadata.js';
import { withCompatTypedArity, installBigintConversions } from '../dispatch/compat-typed-arity.js';
import { isValidInstancePrecision } from '../bignumber/compat-bignumber-instance.js';
import { createCompatRandomSources } from '../dispatch/compat-random-sources.js';
import type { CompatArgumentsError } from '../errors/compat-arguments-error.js';
import {
  BigNumber as CompatBigNumber,
  compatDecimalResult,
  type CompatDecimalBigNumberCtor,
} from '../bignumber/bignumber.js';
import { fractionCompatConstantStringOptions } from '../fraction/fraction-format-parity.js';
import { isCompatFractionValue, compatFractionClass } from '../fraction/fraction-class.js';
import { isFraction as isCoreFraction, scipyConstants } from '@danielsimonjr/mathts-core';
/**
 * mathjs instance methods on `create(all)`: import, typed, compile, and
 * expression scope wired for per-instance evaluate.
 */

import type { mathTyped } from '@danielsimonjr/mathts-core';
import { deepMap, isIndex, isMatrix } from '@danielsimonjr/mathts-core/internal';
import {
  createInstanceEvaluator,
  EVALUATE_SCOPE_OMIT,
  parser as functionsParser,
  runWithConfig,
  type BridgeMatrix,
  type PhysicsEvaluateOptions,
} from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { createCompatHelpEvaluate } from '../help/help-evaluate.js';
import { createCompatHelpClass, createCompatTypedHelp } from '../help/compat-help.js';
import { importFactory, type ImportOptions } from '@danielsimonjr/mathts-functions';
import type { CompatConfig } from '../types/config-types.js';
import { parserToJSON } from '../expression/compat-parser-json.js';
import { compatReplacer, compatReviver } from '../serialization/serialization.js';
import { COMPAT_INTERNAL_NAMES } from './internal-names.generated.js';
const INTERNAL_NAMES: ReadonlySet<string> = new Set<string>(COMPAT_INTERNAL_NAMES);

// MathJS keeps these instance implementation names out of the expression scope. They are
// still needed by the compat wiring and by parsed-node compilation, so hide them at the
// evaluator boundary rather than deleting them from the instance or public constructors.
const COMPAT_EXPRESSION_HIDDEN_NAMES: ReadonlySet<string> = new Set([
  // The numeric scipy.constants (`slug`, `barrel`, `carat`, `kilo`, ...) are native too: mathjs
  // reads the name as a unit when it has one (`1 bbl`) and as an undefined symbol otherwise.
  ...Object.entries(scipyConstants).flatMap(([name, x]) => (typeof x === 'number' ? [name] : [])),
  'importFactory',
  'create',
  'createInstanceEvaluator',
  'compileExpr',
  'emit',
  'on',
  'off',
  'once',
  'factory',
  'Parser',
  'AccessorNode',
  'ArrayNode',
  'AssignmentNode',
  'BlockNode',
  'ConditionalNode',
  'ConstantNode',
  'FunctionAssignmentNode',
  'FunctionNode',
  'IndexNode',
  'Node',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'ResultSet',
  'SymbolNode',
  'Unit',
  'compatBlockResultSet',
  // Native #1676 / #1709 extensions that mathjs does not define. Its embedded docs
  // (`x = cos(angle)`) and parser corpus (`3i0`) use these names as free symbols and
  // expect `Undefined symbol`; an imported value of the same name still wins.
  'angle',
  'i0',
]);
import {
  createCompatExpressionBindings,
  type CompatEvaluatorEvaluate,
  type CompatExpressionApi,
} from '../expression/expression-bindings.js';
import { createParseScopeNumber, createParseScopeNumeric } from '../expression/number-literal.js';
import { createCompatScopedParse } from '../expression/compat-scoped-parse.js';
import { buildCompatExpressionNodeConstructors } from '../expression/compat-expression-nodes.js';
import { sanitizeCompatConfigOptions, scrubConfigCloneFunction } from '../help/config-sanitize.js';
import { numeric as functionsNumeric } from '@danielsimonjr/mathts-functions';
import {
  installCompatNodeCompile,
  type CompatFactoryCompileContext,
} from '../expression/factory-expression.js';
import { wrapBlockArrayAsResultSet } from '../parity/g12-parity.js';
import { wrapCompatUnitConstructor } from '../units/unit.js';
import {
  runWithCompatErrors,
  wrapFactoryCreator,
  type CompatFactory,
} from '../errors/error-mapping.js';
import { installCompatSymbolToTex } from '../parity/totex-parity.js';
import {
  buildExpressionTransforms,
  mathWithTransformValue,
  MATH_WITH_TRANSFORM_EXCLUDED,
} from '../expression/g13-transforms.js';
import {
  asCompatExpressionScopeValue,
  compileWithCompatFactory,
  evaluateWithCompatFactoryCompile,
} from '../expression/factory-expression.js';

/** Compat instance evaluate options: adds `{ safe: true }` mathjs opt-in (#1549). */
export type CompatEvaluateOptions = PhysicsEvaluateOptions & { safe?: boolean };

type MathNamespace = Parameters<typeof importFactory>[2];
type ImportableFactories = Parameters<typeof importFactory>[3];

/** Expression overlay updated by `math.import` and used by instance evaluate. */
export interface CompatExpressionLayers {
  transform: Record<string, unknown>;
  mathWithTransform: Record<string, unknown>;
}

type Emitter = ReturnType<typeof factory_compatBridge.attachEmitter>;
type InstanceEvaluator = ReturnType<typeof createInstanceEvaluator>;
type CompiledExpression = ReturnType<InstanceEvaluator['compile']>;
type ExpressionScope = Parameters<CompiledExpression['evaluate']>[0];
type ExpressionArray = readonly (string | ExpressionArray)[];
type CompiledArray = (CompiledExpression | CompiledArray)[];

interface CompatCompile {
  (expression: string): CompiledExpression;
  (expression: readonly string[]): CompiledExpression[];
  (expression: ExpressionArray): CompiledArray;
  (expression: BridgeMatrix): BridgeMatrix;
}

/** Compile expressions with compatibility policy options. */
export interface CompatCompileWithOptions {
  (expression: string, options?: CompatEvaluateOptions): CompiledExpression;
  (expression: readonly string[], options?: CompatEvaluateOptions): CompiledExpression[];
  (expression: ExpressionArray, options?: CompatEvaluateOptions): CompiledArray;
  (expression: BridgeMatrix, options?: CompatEvaluateOptions): BridgeMatrix;
}

interface CompatEvaluate {
  (expression: string, scope?: ExpressionScope): unknown;
  (expression: ExpressionArray, scope?: ExpressionScope): unknown[];
  (expression: BridgeMatrix, scope?: ExpressionScope): BridgeMatrix;
}

/** Evaluate through the compat expression policy extension. */
export interface CompatEvaluateWithOptions {
  (expression: string, scope: ExpressionScope, options: CompatEvaluateOptions): unknown;
  (expression: ExpressionArray, scope: ExpressionScope, options: CompatEvaluateOptions): unknown[];
  (expression: BridgeMatrix, scope: ExpressionScope, options: CompatEvaluateOptions): BridgeMatrix;
}

/** mathjs batches string arrays with one shared map when scope is omitted (#1776). */
function patchBatchEvaluateScope(
  evaluateFn: InstanceEvaluator['evaluate']
): InstanceEvaluator['evaluate'] {
  const run = evaluateFn as (
    exprOrExprs: string | string[],
    scope?: ExpressionScope,
    options?: PhysicsEvaluateOptions
  ) => unknown;
  return ((
    exprOrExprs: string | string[],
    scope?: ExpressionScope,
    options?: PhysicsEvaluateOptions
  ) => {
    if (
      Array.isArray(exprOrExprs) &&
      exprOrExprs.length > 0 &&
      exprOrExprs.every((entry) => typeof entry === 'string')
    ) {
      const shared = scope === undefined ? {} : scope;
      return run(exprOrExprs, shared, options);
    }
    return run(exprOrExprs, scope, options);
  }) as InstanceEvaluator['evaluate'];
}

function mapExpressions(expression: unknown, operation: (entry: unknown) => unknown): unknown {
  if (Array.isArray(expression)) return deepMap(expression as unknown[], operation);
  if (isMatrix(expression)) {
    const matrix = expression as BridgeMatrix;
    return matrix.map((value: unknown) => operation(value));
  }
  return operation(expression);
}

/** The arguments without the `undefined` ones at the end. */
function withoutTrailingUndefined(args: unknown[]): unknown[] {
  let length = args.length;
  while (length > 0 && args[length - 1] === undefined) length--;
  return args.slice(0, length);
}

/**
 * The `{ safe }` / `{ unsafe }` options object, a compat extension that follows the
 * mathjs arguments (#1549). Only an object that names one of the two keys is an
 * options object; every other extra argument is a mathjs `Too many arguments` error.
 */
function expressionOptionsArgument(
  args: unknown[],
  position: number
): CompatEvaluateOptions | undefined {
  if (args.length !== position + 1) return undefined;
  const candidate = args[position];
  if (candidate === null || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return undefined;
  }
  if (!Object.hasOwn(candidate, 'safe') && !Object.hasOwn(candidate, 'unsafe')) return undefined;
  return candidate as CompatEvaluateOptions;
}

/** mathjs instance API attached by {@link wireCompatInstanceApi}. */
export interface WiredCompatInstance {
  Parser: new () => ReturnType<typeof functionsParser>;
  on: Emitter['on'];
  off: Emitter['off'];
  once: Emitter['once'];
  import: (functions: unknown, options?: ImportOptions) => void;
  typed: typeof mathTyped & { isTypedFunction: (value: unknown) => boolean };
  compile: CompatCompile;
  evaluate: CompatEvaluate;
  reviver: typeof compatReviver;
  replacer: typeof compatReplacer;
  expression: CompatExpressionLayers;
}

/**
 * Instances built by {@link wireCompatInstanceApi}. A WeakSet keeps the brand off
 * the instance, so its property layout (and V8 fast-properties mode) is unchanged.
 */
const wiredInstances = new WeakSet<object>();

/**
 * Registry brand for instances of another bundled copy of compat (#1033), which
 * {@link wiredInstances} cannot see. It sits on the instance's own first prototype
 * level, or on the instance when it has no level (`create({})`).
 */
const INSTANCE_BRAND = Symbol.for('mathts.compat.instance');

function isInstance(value: object): boolean {
  if (wiredInstances.has(value)) return true;
  const proto = Object.getPrototypeOf(value) as object | null;
  const holder = proto !== null && proto !== Object.prototype ? proto : value;
  return Object.hasOwn(holder, INSTANCE_BRAND);
}

/**
 * True when `value` is, or holds at any depth, a compat instance. Reads data
 * properties only, so no user getter runs.
 */
function containsInstance(value: unknown, seen: Set<object>): boolean {
  if (value === null || typeof value !== 'object') return false;
  if (isInstance(value)) return true;
  if (seen.has(value)) return false;
  seen.add(value);
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) return false;
  for (const key of Object.keys(value)) {
    const desc = Object.getOwnPropertyDescriptor(value, key);
    if (desc !== undefined && 'value' in desc && containsInstance(desc.value, seen)) return true;
  }
  return false;
}

// Keep imported factory bindings live in evaluator and compiled scopes. The native importer
// owns resolution, caching, and replacing the value when a new factory is imported.
const importedFactoryGetters = new WeakMap<() => unknown, () => unknown>();

function copyFactoryGetter(target: Record<string, unknown>, key: string, get: () => unknown): void {
  Object.defineProperty(target, key, {
    get,
    set(this: object, value: unknown) {
      Object.defineProperty(this, key, {
        value,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    },
    enumerable: true,
    configurable: true,
  });
}

/**
 * Copy one own enumerable property of `source` onto `target` by value, as a spread does,
 * except that a getter that throws (an imported factory with a missing dependency) is
 * kept as a getter of `target`: mathjs reads such a factory lazily, so it fails where it
 * is read (#1575 G20 D5). A write to the kept getter makes a data property of `target`.
 */
function copyOwnProperty(
  target: Record<string, unknown>,
  source: Record<string, unknown>,
  key: string
): void {
  const desc = Object.getOwnPropertyDescriptor(source, key);
  if (desc === undefined) return;
  if ('value' in desc) {
    target[key] = desc.value;
    return;
  }
  const get = desc.get;
  if (get === undefined) {
    target[key] = undefined;
    return;
  }
  const current = importedFactoryGetters.get(get);
  if (current) {
    copyFactoryGetter(target, key, current);
    return;
  }
  try {
    target[key] = get.call(source);
  } catch {
    Object.defineProperty(target, key, {
      get: () => get.call(source),
      set(value: unknown) {
        Object.defineProperty(target, key, {
          value,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      },
      enumerable: true,
      configurable: true,
    });
  }
}

/**
 * `Object.assign` that keeps a throwing getter lazy ({@link copyOwnProperty}): the own
 * enumerable string keys of `source`, in order, onto `target`.
 *
 * @returns `target`.
 */
function copyOwnProperties(
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> {
  for (const key of Object.keys(source)) copyOwnProperty(target, source, key);
  return target;
}

function scrubDenylist(scope: Record<string, unknown>): void {
  for (const key of EVALUATE_SCOPE_OMIT) {
    delete scope[key];
  }
}

/**
 * Attach mathjs `import` / `typed` / `compile`, rebind evaluate to merged import
 * scope, and keep sandbox denylist intact.
 *
 * @param instance - The compat instance.
 * @param currentConfig - The live config object of the instance.
 * @param bindParser - When `true`, `instance.parser` becomes a parser that evaluates
 *   with the instance evaluator. Default: `false`.
 * @param bindParse - Whether parsed nodes should evaluate in the instance scope.
 * @param constants - Live reads of the instance's configured expression bindings.
 * @param defaultRandom - Random functions supplied by the built-in namespace.
 */
export function wireCompatInstanceApi(
  instance: Record<string, unknown>,
  currentConfig: CompatConfig,
  bindParser: boolean,
  bindParse: boolean,
  constants: Record<string, () => unknown> = {},
  defaultRandom: ReadonlySet<string> = new Set(),
  importedFactories: ImportableFactories = {}
): WiredCompatInstance {
  wiredInstances.add(instance);
  const brandHolder: object = Object.getPrototypeOf(instance) ?? instance;
  Object.defineProperty(brandHolder === Object.prototype ? instance : brandHolder, INSTANCE_BRAND, {
    value: true,
  });
  const expressionLayers: CompatExpressionLayers = {
    transform: {},
    // mathjs 15.3.0: every block evaluates to a ResultSet (#1556) — compat only.
    mathWithTransform: {
      compatBlockResultSet: true,
    },
  };

  // The public instance registers its own parser on first dependency access.
  const instanceTyped = factory_compatBridge.createCompatTyped(false);
  try {
    instanceTyped.addTypes(
      [
        {
          name: 'identifier',
          // The test of mathjs 15.3.0, which applies the pattern to any value: the text
          // of `null`, `undefined`, `true` and `NaN` is an identifier too.
          test: (s: unknown): boolean => /^\p{L}[\p{L}\d]*$/u.test(s as string),
        },
      ],
      'string'
    );
  } catch {
    /* already registered on this typed instance */
  }
  // mathjs converts a boolean argument to a string (`evaluate(true)`), and lists
  // `boolean` among the expected types of a string parameter.
  instanceTyped.addConversion({
    from: 'boolean',
    to: 'string',
    convert: (x: unknown) => String(x),
  });
  // The argument checks of mathjs `evaluate`, `compile` and `parse`: the same typed
  // signatures, so a wrong call throws the mathjs TypeError (message and `data`).
  const accept = (): void => {};
  const evaluateSignatures = (single: (...args: never[]) => unknown, scoped = single) => ({
    string: single,
    'string, Map | Object': scoped,
    'Array | Matrix': single,
    'Array | Matrix, Map | Object': scoped,
  });
  const evaluateArguments = instanceTyped('evaluate', evaluateSignatures(accept)) as (
    ...args: unknown[]
  ) => void;
  const compileArguments = instanceTyped('compile', {
    string: accept,
    'Array | Matrix': accept,
  }) as (...args: unknown[]) => void;
  /** A scope that mathjs accepts as a `Map`: a Map, or an object with the Map methods. */
  const isMapLike = (value: unknown): boolean => {
    if (value instanceof Map) return true;
    if (value === null || typeof value !== 'object') return false;
    const map = value as Record<string, unknown>;
    return (
      typeof map.set === 'function' &&
      typeof map.get === 'function' &&
      typeof map.keys === 'function' &&
      typeof map.has === 'function'
    );
  };
  /** Check the arguments of `evaluate` and throw what mathjs throws. */
  const checkEvaluateArguments = (args: unknown[]): void => {
    if (args.length === 2 && isMapLike(args[1])) {
      evaluateArguments(args[0]);
      return;
    }
    try {
      evaluateArguments(...args);
    } catch (error) {
      // mathjs registers `Map` before `Object`; the typed instance here lists them reversed.
      const data = (error as { data?: { category?: string; index?: number; expected?: string[] } })
        .data;
      if (error instanceof TypeError && data?.category === 'wrongType' && data.index === 1) {
        data.expected = ['Map', 'Object'];
        error.message = error.message.replace('expected: Object or Map', 'expected: Map or Object');
      }
      throw error;
    }
  };
  const parseArguments = instanceTyped('parse', {
    string: accept,
    'Array | Matrix': accept,
    'string, Object': accept,
    'Array | Matrix, Object': accept,
  }) as (...args: unknown[]) => void;
  const instanceBigNumber =
    (instance.BigNumber as typeof CompatBigNumber | undefined) ?? CompatBigNumber;
  installBigintConversions(instanceTyped, instanceBigNumber);

  const mathNs = instance as MathNamespace;
  const publicTyped = withCompatTypedArity(instanceTyped);
  mathNs.typed = publicTyped;
  if (typeof instance.factory === 'function') {
    instance.factory = wrapFactoryCreator(
      instance.factory as (...args: unknown[]) => CompatFactory
    );
  }
  mathNs.expression = expressionLayers;
  // G13 (#1572): the 26 expression-language transforms, built against the
  // instance, and `mathWithTransform` = the instance's function namespace with
  // those 26 replaced by their transforms (the mathjs layout).
  const transforms = buildExpressionTransforms(mathNs as Record<string, unknown>);
  expressionLayers.transform = transforms;
  const emitter = factory_compatBridge.attachEmitter({});
  mathNs.emit = emitter.emit;
  instance.on = emitter.on;
  instance.off = emitter.off;
  instance.once = emitter.once;

  if (defaultRandom.size > 0) {
    const factories = createCompatRandomSources(
      currentConfig as Parameters<typeof factory_compatBridge.createCompatRandomSources>[0],
      (event: string, callback: (current: CompatConfig, previous: CompatConfig) => void) =>
        emitter.on(event, (...args) => {
          callback(...(args as Parameters<typeof callback>));
        })
    );
    for (const [name, build] of Object.entries(factories)) {
      if (!defaultRandom.has(name)) continue;
      instance[name] = build();
      constants[name] = () => instance[name];
    }
  }

  const UnitCtor = instance.Unit as Parameters<typeof wrapCompatUnitConstructor>[0] | undefined;
  const wrappedUnit =
    typeof UnitCtor === 'function' && typeof UnitCtor.isValuelessUnit === 'function'
      ? wrapCompatUnitConstructor(UnitCtor)
      : undefined;
  if (wrappedUnit !== undefined) mathNs.Unit = wrappedUnit;

  // G13 (#1572): `mathWithTransform` mirrors mathjs — every instance function and
  // constant, with the 26 transform names holding their transform versions
  // instead of the plain functions. The entries are live getters over the
  // instance, so config-dependent constants (`pi`, the unit constants, …) and
  // lazy compat wrappers stay live and are not materialised eagerly. The
  // evaluator keeps its own scope (see `buildEvaluatorScope`): the module math
  // scope of `createInstanceEvaluator` already resolves the built-in functions,
  // and statically flattening every instance value into it would override the
  // richer typed signatures the expression language relies on.
  const mwt = expressionLayers.mathWithTransform;
  mwt.compatBlockResultSet = true;
  const wholesaleGetters = new Map<string, () => unknown>();
  for (const key of Object.keys(instance)) {
    if (MATH_WITH_TRANSFORM_EXCLUDED.has(key)) continue;
    if (INTERNAL_NAMES.has(key)) continue;
    const read =
      transforms[key] !== undefined
        ? () => asCompatExpressionScopeValue(mathWithTransformValue(transforms, key))
        : () => {
            const current = instance[key];
            if (typeof current !== 'function') return current;
            const wrapped = asCompatExpressionScopeValue(current);
            if (wrapped !== current) {
              const desc = Object.getOwnPropertyDescriptor(instance, key);
              if (
                desc &&
                desc.configurable &&
                (('value' in desc && desc.writable) || typeof desc.set === 'function')
              ) {
                instance[key] = wrapped;
              }
            }
            return wrapped;
          };
    wholesaleGetters.set(key, read);
    Object.defineProperty(mwt, key, {
      enumerable: true,
      configurable: true,
      get: read,
      // `import` and the transform bookkeeping assign and delete these entries.
      set(value: unknown) {
        Object.defineProperty(mwt, key, {
          value: asCompatExpressionScopeValue(value),
          writable: true,
          enumerable: true,
          configurable: true,
        });
      },
    });
  }
  const noopLoad = (): unknown => undefined;
  const internalImport = importFactory(
    instanceTyped as never,
    noopLoad as never,
    mathNs,
    importedFactories
  );

  let evaluator: InstanceEvaluator;
  /** Wired `evaluate` that `import` must not replace (#1549 safe-policy opt-in). */
  let wiredEvaluate: CompatEvaluate | undefined;
  const expressionApi: CompatExpressionApi = {
    evaluate() {
      throw new Error('compat expression API not wired yet');
    },
    compile() {
      throw new Error('compat expression API not wired yet');
    },
    parser() {
      throw new Error('compat expression API not wired yet');
    },
  };
  const evaluatorEvaluateRef: { current?: InstanceEvaluator['evaluate'] } = {};
  const compatExpressionBindings = createCompatExpressionBindings(
    () => expressionApi,
    () => expressionLayers.mathWithTransform,
    () => {
      const run = evaluatorEvaluateRef.current;
      if (run === undefined) {
        throw new Error('compat evaluator is not wired yet');
      }
      return run as CompatEvaluatorEvaluate;
    },
    () => instance.createUnit as (...args: unknown[]) => unknown
  );
  // Every expression entry point of the instance runs through here, so this is
  // also where a native error becomes the mathjs error (#1799).
  const runBound = <T extends (...args: never[]) => unknown>(name: string, fn: T, length = 2): T =>
    setFunctionMetadata(
      {
        [name](...args: never[]) {
          return runWithCompatErrors(() => runWithConfig(currentConfig, () => fn(...args)));
        },
      }[name],
      'length',
      length
    ) as T;

  /** Compat shims that must win over the functions singleton in `evaluate` (#1589). */
  const EVALUATE_SCOPE_OVERRIDES = [
    'zpk2tf',
    'freqz',
    'format',
    // G05 (#1553, #1584): the mathjs 15.3.0 schur/sylvester/lyap/solveODE adapters.
    'schur',
    'sylvester',
    'lyap',
    'solveODE',
  ] as const;

  function syncEvaluateScopeOverrides(): void {
    for (const name of EVALUATE_SCOPE_OVERRIDES) {
      if (Object.hasOwn(importedFactories, name)) continue;
      const fn = instance[name];
      if (typeof fn === 'function') {
        expressionLayers.mathWithTransform[name] = asCompatExpressionScopeValue(fn);
      } else {
        delete expressionLayers.mathWithTransform[name];
      }
    }
  }

  /** mathjs `node._compile(math, …)` namespace: includes `parse`/`evaluate`/… unlike public `mathWithTransform`. */
  let factoryCompileMath: Record<string, unknown> = {};
  let normalizeCompiledValue: (value: unknown) => unknown = (value) => value;
  let factoryCompileCtx: CompatFactoryCompileContext = {
    mathWithTransform: factoryCompileMath,
    unitCtor: undefined,
    normalizeValue: (value) => normalizeCompiledValue(value),
  };

  function rebuildFactoryCompileMath(): void {
    const scope: Record<string, unknown> = {};
    const applyTransform = expressionLayers.transform.apply;
    if (typeof applyTransform === 'function') {
      scope.apply = asCompatExpressionScopeValue(applyTransform);
    }
    const imported = buildEvaluatorScope();
    const scrubbedImports = copyOwnProperties({}, imported);
    for (const key of EVALUATE_SCOPE_OMIT) {
      delete scrubbedImports[key];
    }
    for (const [key, get] of wholesaleGetters) {
      if (EVALUATE_SCOPE_OMIT.has(key)) continue;
      // Valueless units such as `chain` must compile as symbols, not the Chain constructor.
      if (key === 'chain') continue;
      Object.defineProperty(scope, key, {
        enumerable: true,
        configurable: true,
        get,
        set(value: unknown) {
          Object.defineProperty(scope, key, {
            value,
            writable: true,
            enumerable: true,
            configurable: true,
          });
        },
      });
    }
    for (const key of Object.keys(scrubbedImports)) {
      // Instance wholesale getters (config-aware) must win over stale `mathWithTransform` copies.
      if (wholesaleGetters.has(key)) continue;
      copyOwnProperty(scope, scrubbedImports, key);
    }
    delete scope.chain;
    delete scope.import;
    /** mathjs keeps `import` off the compile namespace (security tests expect `Undefined function import`). */
    const FACTORY_OMIT_NO_RESTORE = new Set(['import', 'chain', 'importFactory', 'compileExpr']);
    for (const key of EVALUATE_SCOPE_OMIT) {
      if (
        FACTORY_OMIT_NO_RESTORE.has(key) ||
        INTERNAL_NAMES.has(key) ||
        (COMPAT_EXPRESSION_HIDDEN_NAMES.has(key) &&
          !Object.hasOwn(expressionLayers.mathWithTransform, key)) ||
        Object.hasOwn(scope, key)
      ) {
        continue;
      }
      const wholesale = wholesaleGetters.get(key);
      if (wholesale !== undefined) {
        Object.defineProperty(scope, key, {
          enumerable: true,
          configurable: true,
          get: wholesale,
          set(value: unknown) {
            Object.defineProperty(scope, key, {
              value,
              writable: true,
              enumerable: true,
              configurable: true,
            });
          },
        });
        continue;
      }
      const instFn = (instance as Record<string, unknown>)[key];
      if (typeof instFn === 'function') {
        scope[key] = asCompatExpressionScopeValue(instFn);
      }
    }
    for (const [key, binding] of Object.entries(compatExpressionBindings)) {
      if (!Object.hasOwn(scope, key)) scope[key] = binding;
    }
    const matrixLiteralsKey = Symbol.for('mathts.expression.matrixLiterals');
    Object.defineProperty(scope, matrixLiteralsKey, {
      value: () => currentConfig.matrix === 'Matrix',
      enumerable: false,
      configurable: true,
    });
    for (const name of EVALUATE_SCOPE_OVERRIDES) {
      if (Object.hasOwn(importedFactories, name)) continue;
      const fn = instance[name];
      if (typeof fn === 'function') {
        scope[name] = asCompatExpressionScopeValue(fn);
      }
    }
    for (const [name, get] of Object.entries(constants)) {
      if (EVALUATE_SCOPE_OMIT.has(name)) continue;
      if (Object.hasOwn(scrubbedImports, name)) continue;
      // An expression calls the transform of a function that has one (mathjs
      // `mathWithTransform`): `true | x` short-circuits in the `bitOr` transform.
      if (Object.hasOwn(expressionLayers.transform, name)) continue;
      Object.defineProperty(scope, name, { enumerable: true, get });
    }
    if (typeof instance.num === 'function') scope.num = asCompatExpressionScopeValue(instance.num);
    if (typeof instance.den === 'function') scope.den = asCompatExpressionScopeValue(instance.den);
    if (evaluator !== undefined) {
      const innerParse = evaluator.parse;
      const sandboxParse = (expr: string) => innerParse(expr);
      Object.defineProperty(scope, 'parse', {
        value: sandboxParse,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    }
    const parseScopeNumber = createParseScopeNumber((...args: unknown[]) =>
      typeof instance.number === 'function'
        ? (instance.number as (...a: unknown[]) => unknown)(...args)
        : Number(args[0])
    );
    scope.number = parseScopeNumber;
    scope.numeric = createParseScopeNumeric(
      parseScopeNumber,
      functionsNumeric as (v: unknown, t?: string) => unknown,
      (value: unknown) => (instance.fraction as (v: unknown) => unknown)(value)
    );
    if (typeof compatExpressionBindings.parser === 'function') {
      scope.parser = compatExpressionBindings.parser;
    }
    if (typeof compatExpressionBindings.evaluate === 'function') {
      scope.evaluate = compatExpressionBindings.evaluate;
    }
    if (typeof compatExpressionBindings.help === 'function') {
      scope.help = compatExpressionBindings.help;
    }
    for (const key of ['simplify', 'derivative', 'resolve'] as const) {
      if (Object.hasOwn(scope, key)) continue;
      const val = (instance as Record<string, unknown>)[key];
      if (typeof val === 'function') {
        scope[key] = asCompatExpressionScopeValue(val);
      }
    }
    scope.reviver = instance.reviver;
    const innerConfigFn = instance.config;
    if (typeof innerConfigFn === 'function') {
      const configWrapper = (...args: unknown[]) => {
        const configArgs = args.length > 0 ? sanitizeCompatConfigOptions(args[0]) : args;
        const result = (innerConfigFn as (...a: unknown[]) => unknown)(...configArgs);
        scrubConfigCloneFunction(result);
        syncEvaluateScopeOverrides();
        rebuildFactoryCompileMath();
        return result;
      };
      Object.defineProperty(scope, 'config', {
        value: configWrapper,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    }
    if (typeof scope.subset === 'function') {
      const origSubset = scope.subset as (...args: unknown[]) => unknown;
      const subsetWrapper = (...args: unknown[]) => {
        let callArgs = args;
        if (args.length >= 3) {
          const value = args[2];
          if (Array.isArray(value)) {
            callArgs = args.slice();
            callArgs[2] = value.slice();
          }
        }
        if (callArgs.length >= 2) {
          const idx = callArgs[1];
          if (
            idx !== null &&
            typeof idx === 'object' &&
            (idx as { isIndex?: boolean }).isIndex === true &&
            !isIndex(idx)
          ) {
            throw new TypeError(
              'Unexpected type of argument in function subset (expected: Index, actual: Object, index: 1)'
            );
          }
        }
        return origSubset(...callArgs);
      };
      Object.defineProperty(scope, 'subset', {
        value: subsetWrapper,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    }
    // The factory compile namespace is also used by evaluate/parse(...).evaluate. Keep
    // explicitly imported overrides, but do not leak compat's implementation bindings into
    // the default expression scope.
    for (const key of COMPAT_EXPRESSION_HIDDEN_NAMES) {
      if (!Object.hasOwn(expressionLayers.mathWithTransform, key)) delete scope[key];
    }
    factoryCompileMath = scope;
    factoryCompileCtx = {
      mathWithTransform: scope,
      unitCtor: instance.Unit,
      instance: instance as Record<string, unknown>,
      hiddenNames: COMPAT_EXPRESSION_HIDDEN_NAMES,
      normalizeValue: (value) => normalizeCompiledValue(value),
    };
  }

  /**
   * Compat runs the mathjs policy by default (#1549): no AST validator, no
   * result sanitizer, and the mathjs scope. `{ safe: true }` opts back into
   * the typed-API hardening for that call.
   */
  function policyOptions(options?: CompatEvaluateOptions): PhysicsEvaluateOptions | undefined {
    if (options?.safe === true && options?.unsafe === true) {
      throw new TypeError('Pass either `{ safe: true }` or `{ unsafe: true }`, not both');
    }
    if (options?.safe === true) {
      const { safe: _safe, ...rest } = options;
      return rest;
    }
    return { ...options, unsafe: true };
  }

  function rebindInstanceHelp(): void {
    const instEvaluate = instance.evaluate as WiredCompatInstance['evaluate'];
    const helpEvaluate = createCompatHelpEvaluate(
      (expr, scope) => instEvaluate(expr, scope) as unknown,
      () => {
        const cfg = instance.config;
        return typeof cfg === 'function'
          ? ({ ...(cfg as () => Record<string, unknown>)() } as Record<string, unknown>)
          : {};
      }
    );
    type HelpCtor = new (doc: unknown) => unknown;
    const Help = createCompatHelpClass({ evaluate: helpEvaluate }) as HelpCtor;
    instance.Help = Help;
    const help = createCompatTypedHelp(
      instanceTyped as Parameters<typeof createCompatTypedHelp>[0],
      expressionLayers.mathWithTransform,
      Help as Parameters<typeof createCompatTypedHelp>[2]
    );
    instance.help = setFunctionMetadata(help, 'length', 2);
  }

  /**
   * The scope `createInstanceEvaluator` sees. The public `mathWithTransform`
   * carries the full instance surface as live getters (#1572), but the module
   * math scope already resolves those built-ins with their full typed
   * signatures. Only the compat markers, the wrapped `Unit`, and names that
   * `import` added or overrode (data properties, not the wholesale getters)
   * need to reach the evaluator.
   */
  function buildInstanceParseScope(): Record<string, unknown> {
    // Kept for parity with mathjs `mathWithTransform` spread shape; merged into live compile scope.
    const imported = buildEvaluatorScope();
    const scope: Record<string, unknown> = copyOwnProperties(
      copyOwnProperties({}, expressionLayers.mathWithTransform as Record<string, unknown>),
      imported
    );
    for (const key of EVALUATE_SCOPE_OMIT) {
      delete scope[key];
    }
    return scope;
  }

  function buildEvaluatorScope(): Record<string, unknown> {
    // The safe evaluator needs a trusted constructor for valueless unit symbols.
    const scope: Record<string, unknown> = {};
    if (wrappedUnit !== undefined) scope.Unit = wrappedUnit;
    // Expression `apply` is the one-based transform (`expression.transform.apply`),
    // not the programmatic alias `mapSlices` (`formerly: 'apply'`). The module math
    // scope only overlays the other 25 transforms; mirror mathjs by wiring apply here.
    const applyTransform = expressionLayers.transform.apply;
    if (typeof applyTransform === 'function') {
      scope.apply = applyTransform;
    }
    // #1778: one-based `print` for evaluate/compile (module mathScope transform is stale).
    const printTransform = expressionLayers.transform.print;
    if (typeof printTransform === 'function') {
      scope.print = printTransform;
    }
    for (const key of ['map', 'filter', 'forEach'] as const) {
      const tr = expressionLayers.transform[key];
      if (typeof tr === 'function') {
        scope[key] = tr;
      }
    }
    if (typeof instance.num === 'function') scope.num = instance.num;
    if (typeof instance.den === 'function') scope.den = instance.den;
    if (typeof instance.unit === 'function') scope.unit = instance.unit;
    if (typeof instance.createUnit === 'function') scope.createUnit = instance.createUnit;
    for (const key of Object.keys(mwt)) {
      const desc = Object.getOwnPropertyDescriptor(mwt, key);
      if (desc === undefined) continue;
      // The default marker is an internal implementation detail. If a caller explicitly
      // imports a replacement value, it becomes a real expression binding again.
      if (key === 'compatBlockResultSet' && 'value' in desc && desc.value === true) continue;
      if (desc.get !== undefined) {
        // A wholesale getter is supplied by the module math scope; a getter that
        // `import` installed later (a lazy factory import) resolves here, like
        // the scope spread did before the G13 split.
        if (wholesaleGetters.get(key) === desc.get) continue;
        if (Object.hasOwn(importedFactories, key)) {
          let current = importedFactoryGetters.get(desc.get);
          if (!current) {
            current = () => mwt[key];
            importedFactoryGetters.set(desc.get, current);
            importedFactoryGetters.set(current, current);
          }
          copyFactoryGetter(scope, key, current);
          continue;
        }
        try {
          scope[key] = desc.get();
        } catch {
          // mathjs resolves an imported factory on first read, so a factory with a missing
          // dependency fails only where it is read (#1575 G20 D5): keep the getter.
          const get = desc.get;
          Object.defineProperty(scope, key, {
            get: () => get.call(mwt),
            set(value: unknown) {
              Object.defineProperty(scope, key, {
                value,
                writable: true,
                enumerable: true,
                configurable: true,
              });
            },
            enumerable: true,
            configurable: true,
          });
        }
      } else if ('value' in desc) {
        scope[key] = desc.value;
      }
    }
    const parseScopeNumber = createParseScopeNumber((...args: unknown[]) =>
      typeof instance.number === 'function'
        ? (instance.number as (...a: unknown[]) => unknown)(...args)
        : Number(args[0])
    );
    scope.number = parseScopeNumber;
    scope.numeric = createParseScopeNumeric(
      parseScopeNumber,
      functionsNumeric as (v: unknown, t?: string) => unknown,
      (value: unknown) => (instance.fraction as (v: unknown) => unknown)(value)
    );
    return scope;
  }

  function rebindEvaluator(): InstanceEvaluator {
    scrubDenylist(expressionLayers.mathWithTransform);
    syncEvaluateScopeOverrides();
    const instanceBigNumberCtor = instance.BigNumber as CompatDecimalBigNumberCtor;
    const coerceFractionConfig = (value: unknown): unknown => {
      if (currentConfig.number !== 'Fraction') return value;
      if (isCompatFractionValue(value)) return value;
      if (isCoreFraction(value)) {
        return new compatFractionClass(value.numerator, value.denominator);
      }
      if (Array.isArray(value)) {
        let changed = false;
        const mapped = value.map((entry) => {
          const next = coerceFractionConfig(entry);
          if (next !== entry) changed = true;
          return next;
        });
        return changed ? mapped : value;
      }
      if (
        typeof value === 'object' &&
        value !== null &&
        (value as { isMatrix?: boolean }).isMatrix === true &&
        typeof (value as { map?: (fn: (x: unknown) => unknown) => unknown }).map === 'function'
      ) {
        return (value as { map: (fn: (x: unknown) => unknown) => unknown }).map((entry) =>
          coerceFractionConfig(entry)
        );
      }
      if (
        typeof value === 'object' &&
        value !== null &&
        value.constructor === Object &&
        'n' in value &&
        'd' in value
      ) {
        const parts = value as { s?: number | bigint; n: number | bigint; d: number | bigint };
        const s = typeof parts.s === 'bigint' ? parts.s : BigInt(parts.s ?? 1);
        const n = typeof parts.n === 'bigint' ? parts.n : BigInt(parts.n);
        const d = typeof parts.d === 'bigint' ? parts.d : BigInt(parts.d);
        return new compatFractionClass(s < 0n ? -n : n, d);
      }
      // A number or a string result stays one (mathjs: `SQRT2`, `2^0.5`, `"abc"` under
      // `number: 'Fraction'` are a number and a string).
      return value;
    };
    const normalizeDecimal = (value: unknown): unknown =>
      coerceFractionConfig(compatDecimalResult(value, instanceBigNumberCtor));
    normalizeCompiledValue = normalizeDecimal;
    evaluator = createInstanceEvaluator(
      buildEvaluatorScope(),
      new Set([...COMPAT_INTERNAL_NAMES, ...COMPAT_EXPRESSION_HIDDEN_NAMES]),
      true,
      constants,
      true,
      normalizeDecimal,
      compatExpressionBindings
    );
    const parseScopeNumber = createParseScopeNumber((...args: unknown[]) =>
      typeof instance.number === 'function'
        ? (instance.number as (...a: unknown[]) => unknown)(...args)
        : Number(args[0])
    );
    const parseScopeNumeric = createParseScopeNumeric(
      parseScopeNumber,
      functionsNumeric as (v: unknown, t?: string) => unknown,
      (value: unknown) => (instance.fraction as (v: unknown) => unknown)(value)
    );
    const liveParseScope = copyOwnProperties(buildInstanceParseScope(), factoryCompileMath);
    const expressionNodes = buildCompatExpressionNodeConstructors(
      liveParseScope,
      instance as Record<string, unknown>
    );
    for (const [name, ctor] of Object.entries(expressionNodes)) {
      instance[name] = ctor;
    }
    installCompatNodeCompile(expressionNodes.Node, () => factoryCompileCtx);
    const unitForTex = instance.Unit as { isValuelessUnit?: (name: string) => boolean } | undefined;
    if (typeof unitForTex?.isValuelessUnit === 'function') {
      installCompatSymbolToTex(
        expressionNodes.SymbolNode,
        instance as Record<string, unknown>,
        unitForTex as { isValuelessUnit: (name: string) => boolean }
      );
    }
    evaluator.parse = createCompatScopedParse(
      liveParseScope,
      instance as Record<string, unknown>,
      true,
      parseScopeNumeric,
      (value: unknown) => coerceFractionConfig(compatDecimalResult(value, instanceBigNumberCtor)),
      instance as Record<string, unknown>
    );
    evaluator.evaluate = patchBatchEvaluateScope(evaluator.evaluate);
    evaluatorEvaluateRef.current = evaluator.evaluate;
    const expressionCompileApi = {
      parse: (expr: string) => evaluator.parse(expr),
      compileTree: (expr: string, options?: PhysicsEvaluateOptions) =>
        evaluator.compile(expr, options),
    };
    const ResultSetCtor = instance.ResultSet as new (entries?: unknown[]) => unknown;
    const factoryCtx = (): CompatFactoryCompileContext => ({
      mathWithTransform: factoryCompileMath,
      unitCtor: instance.Unit,
      instance: instance as Record<string, unknown>,
      hiddenNames: COMPAT_EXPRESSION_HIDDEN_NAMES,
    });
    /** One expression text, under the mathjs policy or (`{ safe: true }`) the safe one. */
    const evaluateText = (
      text: string,
      scope: ExpressionScope | undefined,
      options: CompatEvaluateOptions | undefined
    ): unknown => {
      const compatPolicy = options?.safe !== true;
      const value = evaluateWithCompatFactoryCompile(
        expressionCompileApi,
        text,
        scope as Record<string, unknown> | undefined,
        policyOptions(options),
        compatPolicy,
        factoryCtx()
      );
      // A mathjs-policy block is already a ResultSet (BlockNode); the safe compiler returns an array.
      return compatPolicy ? value : wrapBlockArrayAsResultSet(value, text, ResultSetCtor);
    };
    /** Normalize each entry before compilation or batch evaluation. */
    const entryText = (entry: unknown): string => {
      if (typeof entry === 'string' || typeof entry === 'boolean') return String(entry);
      parseArguments(entry);
      throw new TypeError('String expected');
    };
    const evaluateInput = (
      expression: unknown,
      scope?: ExpressionScope,
      options?: CompatEvaluateOptions
    ): unknown => {
      if (typeof expression === 'string') {
        return normalizeDecimal(evaluateText(expression, scope, options));
      }
      const shared = scope === undefined ? new Map<string, unknown>() : scope;
      return normalizeDecimal(
        mapExpressions(expression, (entry) => evaluateText(entryText(entry), shared, options))
      );
    };
    const evaluateWithPolicy = (args: unknown[], options?: CompatEvaluateOptions): unknown => {
      checkEvaluateArguments(args);
      const expression = args[0];
      return typeof expression === 'boolean'
        ? expression
        : evaluateInput(expression, args[1] as ExpressionScope, options);
    };
    const evaluate = runBound('evaluate', (...args: unknown[]) => evaluateWithPolicy(args));
    const bindSignature = (length: number) =>
      runBound(
        'evaluate',
        (input: unknown, scope: ExpressionScope) =>
          evaluateInput(input, length === 2 ? scope : undefined),
        length
      );
    let evaluateDispatch: object | undefined;
    defineLazyTypedSurface(
      evaluate,
      () =>
        (evaluateDispatch ??= instanceTyped(
          'evaluate',
          evaluateSignatures(bindSignature(1), bindSignature(2))
        ))
    );
    instance.evaluate = evaluate;
    instance.evaluateWithOptions = runBound(
      'evaluateWithOptions',
      (...args: unknown[]) => {
        const options = expressionOptionsArgument(args, 2);
        return evaluateWithPolicy(options === undefined ? args : args.slice(0, 2), options);
      },
      3
    );
    const compileInput = (input: unknown, options?: CompatEvaluateOptions): unknown =>
      mapExpressions(input, (entry) => {
        const compiled = compileWithCompatFactory(
          expressionCompileApi,
          entryText(entry),
          policyOptions(options),
          options?.safe !== true,
          factoryCtx()
        );
        return {
          evaluate: runBound(
            'evaluate',
            (...ea: unknown[]) =>
              normalizeDecimal((compiled.evaluate as (...a: unknown[]) => unknown)(...ea)),
            1
          ),
        };
      });
    instance.compile = setFunctionMetadata(
      instanceTyped('compile', {
        'string | Array | Matrix': runBound('compile', (input: unknown) => compileInput(input), 1),
      }),
      'length',
      2
    );
    instance.compileExpr = runBound('compileExpr', (...args: unknown[]) => {
      const options = expressionOptionsArgument(args, 1);
      compileArguments(...(options === undefined ? args : args.slice(0, 1)));
      return compileInput(args[0], options);
    });
    // The instance functions count their arguments as mathjs does: pass none that is absent.
    expressionApi.evaluate = (...args: unknown[]) =>
      (instance.evaluate as (...a: unknown[]) => unknown)(...withoutTrailingUndefined(args));
    expressionApi.compile = (...args: unknown[]) =>
      (instance.compile as (...a: unknown[]) => unknown)(...withoutTrailingUndefined(args)) as {
        evaluate(scope?: Record<string, unknown>): unknown;
      };
    expressionApi.parser = () => new ParserClass();
    rebindInstanceHelp();
    rebuildFactoryCompileMath();
    wiredEvaluate = instance.evaluate as CompatEvaluate;
    return evaluator;
  }

  function mathImport(functions: unknown, options?: ImportOptions): void {
    if (arguments.length === 0 || arguments.length > 2) {
      const ArgsError = instance.ArgumentsError as typeof CompatArgumentsError;
      throw new ArgsError('import', arguments.length, 1, 2);
    }
    if (containsInstance(functions, new Set())) {
      throw new TypeError(
        'import of a math instance is not supported; import its functions (an object of functions or factories) instead'
      );
    }
    internalImport(functions, options);
    if (wiredEvaluate !== undefined) {
      instance.evaluate = wiredEvaluate;
    }
    scrubDenylist(expressionLayers.mathWithTransform);
    syncEvaluateScopeOverrides();
    rebuildFactoryCompileMath();
  }

  // The mathjs 15.3.0 `Parser` (expression/Parser.js), member for member: the scope is
  // a `Map` held in a non-writable own `scope`, and everything else lives on the
  // prototype. It evaluates with the instance evaluator, so it resolves imported names,
  // uses the instance config and hides the internal names (#1216).
  interface ParserThis {
    readonly scope: Map<string, unknown>;
    evaluate(expr: unknown): unknown;
    set(name: string, value: unknown): unknown;
  }
  /** The `{ safe }` options of a parser, a compat extension; kept off the object. */
  const parserOptions = new WeakMap<object, CompatEvaluateOptions>();
  const Parser = function Parser(this: ParserThis): void {
    if (!(this instanceof Parser)) {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    }
    Object.defineProperty(this, 'scope', { value: new Map<string, unknown>(), writable: false });
  } as {
    (this: ParserThis): void;
    new (): ParserThis;
    prototype: Record<string, unknown>;
    fromJSON?: (json: { variables: object; functions: object }) => ParserThis;
  };
  Object.defineProperty(Parser, 'length', { value: 0 });
  const isValidParserVariableName = (name: string): boolean => {
    if (name.length === 0) return false;
    const parseFn = instance.parse as {
      isAlpha: (c: string, p: string, n: string) => boolean;
      isDigit: (c: string) => boolean;
    };
    for (let i = 0; i < name.length; i++) {
      const valid =
        parseFn.isAlpha(name.charAt(i), name.charAt(i - 1), name.charAt(i + 1)) ||
        (i > 0 && parseFn.isDigit(name.charAt(i)));
      if (!valid) return false;
    }
    return true;
  };
  Parser.prototype.type = 'Parser';
  Parser.prototype.isParser = true;
  Parser.prototype.evaluate = function (this: ParserThis, expr: unknown): unknown {
    const run = instance.evaluate as (...args: unknown[]) => unknown;
    const options = parserOptions.get(this);
    if (options === undefined) return run(expr, this.scope);
    const evaluateWithOptions = instance.evaluateWithOptions as (...args: unknown[]) => unknown;
    return evaluateWithOptions(expr, this.scope, options);
  };
  Parser.prototype.get = function (this: ParserThis, name: string): unknown {
    if (this.scope.has(name)) return this.scope.get(name);
    return undefined;
  };
  Parser.prototype.getAll = function (this: ParserThis): Record<string, unknown> {
    const object: Record<string, unknown> = {};
    for (const [key, value] of this.scope) {
      // mathjs copies with `setSafeProperty`: a name of Object.prototype is refused.
      if (key in Object.prototype) throw new Error('No access to property "' + key + '"');
      object[key] = value;
    }
    return object;
  };
  Parser.prototype.getAllAsMap = function (this: ParserThis): Map<string, unknown> {
    return this.scope;
  };
  Parser.prototype.set = function (this: ParserThis, name: string, value: unknown): unknown {
    if (!isValidParserVariableName(name)) {
      throw new Error(
        `Invalid variable name: '${name}'. Variable names must follow the specified rules.`
      );
    }
    this.scope.set(name, value);
    return value;
  };
  Parser.prototype.remove = function (this: ParserThis, name: string): void {
    this.scope.delete(name);
  };
  Parser.prototype.clear = function (this: ParserThis): void {
    this.scope.clear();
  };
  Parser.prototype.toJSON = function (this: ParserThis): unknown {
    return parserToJSON(this.scope);
  };
  Parser.fromJSON = function (json: { variables: object; functions: object }): ParserThis {
    const parser = new Parser();
    Object.entries(json.variables).forEach(([name, value]) => parser.set(name, value));
    Object.entries(json.functions).forEach(([_name, fn]) => parser.evaluate(fn));
    return parser;
  };
  const ParserClass = Parser as WiredCompatInstance['Parser'] & typeof Parser;
  instance.Parser = ParserClass;
  instance.parserWithOptions = (options: CompatEvaluateOptions) => {
    const parser = new ParserClass();
    if (options?.safe !== undefined || options?.unsafe !== undefined) {
      parserOptions.set(parser, options);
    }
    return parser;
  };
  if (bindParser) {
    const instanceParser = instanceTyped('parser', {
      '': () => new ParserClass(),
    }) as typeof functionsParser;
    instance.parser = setFunctionMetadata(instanceParser, 'length', 2);
  }

  instance.import = mathImport;
  instance.typed = publicTyped;

  const initialEvaluator = rebindEvaluator();
  syncEvaluateScopeOverrides();
  const innerConfig = instance.config as ((...args: unknown[]) => unknown) | undefined;
  if (typeof innerConfig === 'function') {
    const configWrapper = ((...args: unknown[]) => {
      const configArgs = args.length > 0 ? sanitizeCompatConfigOptions(args[0]) : args;
      const result = innerConfig(...configArgs);
      scrubConfigCloneFunction(result);
      if (args.length === 0 && !isValidInstancePrecision(currentConfig.precision)) return result;
      syncEvaluateScopeOverrides();
      rebuildFactoryCompileMath();
      return result;
    }) as typeof innerConfig;
    Object.defineProperties(configWrapper, Object.getOwnPropertyDescriptors(innerConfig));
    instance.config = configWrapper;
  }
  if (bindParse) {
    instance.parse = new Proxy(setFunctionMetadata(initialEvaluator.parse, 'length', 2), {
      apply: (_target, receiver, args) => {
        parseArguments(...args);
        let parseArgs: unknown[] = args;
        if (parseArgs[1] !== null && typeof parseArgs[1] === 'object') {
          const opts = { ...(parseArgs[1] as Record<string, unknown>) };
          const nodes = opts.nodes;
          if (nodes !== null && typeof nodes === 'object') {
            const wrappedNodes: Record<string, unknown> = {};
            for (const [key, ctor] of Object.entries(nodes as Record<string, unknown>)) {
              if (typeof ctor !== 'function') {
                wrappedNodes[key] = ctor;
                continue;
              }
              const Ctor = ctor as new (args: unknown) => unknown;
              function WrappedCustomNode(this: unknown, ...ctorArgs: unknown[]): unknown {
                if (new.target === undefined) {
                  throw new TypeError(`Class constructor ${key} cannot be invoked without 'new'`);
                }
                const nodeArgs =
                  ctorArgs.length > 0 && ctorArgs[0] !== undefined ? ctorArgs[0] : [];
                return Reflect.construct(Ctor, [nodeArgs], new.target);
              }
              Object.setPrototypeOf(WrappedCustomNode, Ctor);
              WrappedCustomNode.prototype = Ctor.prototype;
              wrappedNodes[key] = WrappedCustomNode;
            }
            opts.nodes = wrappedNodes;
            parseArgs = [parseArgs[0], opts];
          }
        }
        const node = runWithCompatErrors(() =>
          runWithConfig(currentConfig, () => Reflect.apply(evaluator.parse, receiver, parseArgs))
        );
        return formatFractionNode(
          node as { toString(options?: unknown): string },
          currentConfig.number as string | undefined
        );
      },
    });
  }

  return {
    Parser: ParserClass,
    on: emitter.on,
    off: emitter.off,
    once: emitter.once,
    import: mathImport,
    typed: publicTyped,
    compile: instance.compile as WiredCompatInstance['compile'],
    evaluate: instance.evaluate as WiredCompatInstance['evaluate'],
    reviver: compatReviver,
    replacer: compatReplacer,
    expression: expressionLayers,
  };
}

/** Customize Fraction rendering without binding the node constructor or other methods. */
export function formatFractionNode<T extends { toString(options?: unknown): string }>(
  node: T,
  mode?: string
): T {
  if (mode !== 'Fraction') return node;
  return new Proxy(node, {
    get(target, key, receiver) {
      if (key === 'toString')
        return (options?: Parameters<typeof fractionCompatConstantStringOptions>[0]) =>
          target.toString(fractionCompatConstantStringOptions(options));
      return Reflect.get(target, key, receiver);
    },
  });
}
