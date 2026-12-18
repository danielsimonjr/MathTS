import typedFunction from 'typed-function';
import { ArgumentsError, DimensionError, IndexError } from '../../error/index.js';
import { factory, isFactory, type FactoryFunction, type LegacyFactory } from './factory.js';
import {
  isAccessorNode,
  isArray,
  isArrayNode,
  isAssignmentNode,
  isBigInt,
  isBigNumber,
  isBlockNode,
  isBoolean,
  isChain,
  isCollection,
  isComplex,
  isConditionalNode,
  isConstantNode,
  isDate,
  isDenseMatrix,
  isFraction,
  isFunction,
  isFunctionAssignmentNode,
  isFunctionNode,
  isHelp,
  isIndex,
  isIndexNode,
  isMap,
  isMatrix,
  isNode,
  isNull,
  isNumber,
  isObject,
  isObjectNode,
  isOperatorNode,
  isParenthesisNode,
  isPartitionedMap,
  isRange,
  isRangeNode,
  isRegExp,
  isRelationalNode,
  isResultSet,
  isSparseMatrix,
  isString,
  isSymbolNode,
  isUndefined,
  isUnit,
} from '../predicates/factory-guards.js';
import { deepFlatten, isLegacyFactory } from '../../collections/object.js';
import { isObjectWrappingMap } from '../../collections/map.js';
import { DEFAULT_CONFIG, type ConfigOptions } from '../../config/config.js';

// Re-export ConfigOptions for backward compatibility
export type { ConfigOptions };
import { configFactory } from './config-function.js';
import { importFactory, type ImportOptions } from './import.js';
import type { TypedFunction } from './typed.js';

/**
 * Type for the mathjs instance
 */
export interface MathTSInstance {
  // Type checking functions
  isNumber: typeof isNumber;
  isComplex: typeof isComplex;
  isBigNumber: typeof isBigNumber;
  isBigInt: typeof isBigInt;
  isFraction: typeof isFraction;
  isUnit: typeof isUnit;
  isString: typeof isString;
  isArray: typeof isArray;
  isMatrix: typeof isMatrix;
  isCollection: typeof isCollection;
  isDenseMatrix: typeof isDenseMatrix;
  isSparseMatrix: typeof isSparseMatrix;
  isRange: typeof isRange;
  isIndex: typeof isIndex;
  isBoolean: typeof isBoolean;
  isResultSet: typeof isResultSet;
  isHelp: typeof isHelp;
  isFunction: typeof isFunction;
  isDate: typeof isDate;
  isRegExp: typeof isRegExp;
  isObject: typeof isObject;
  isMap: typeof isMap;
  isPartitionedMap: typeof isPartitionedMap;
  isObjectWrappingMap: typeof isObjectWrappingMap;
  isNull: typeof isNull;
  isUndefined: typeof isUndefined;
  isAccessorNode: typeof isAccessorNode;
  isArrayNode: typeof isArrayNode;
  isAssignmentNode: typeof isAssignmentNode;
  isBlockNode: typeof isBlockNode;
  isConditionalNode: typeof isConditionalNode;
  isConstantNode: typeof isConstantNode;
  isFunctionAssignmentNode: typeof isFunctionAssignmentNode;
  isFunctionNode: typeof isFunctionNode;
  isIndexNode: typeof isIndexNode;
  isNode: typeof isNode;
  isObjectNode: typeof isObjectNode;
  isOperatorNode: typeof isOperatorNode;
  isParenthesisNode: typeof isParenthesisNode;
  isRangeNode: typeof isRangeNode;
  isRelationalNode: typeof isRelationalNode;
  isSymbolNode: typeof isSymbolNode;
  isChain: typeof isChain;

  // Core functions
  config: (config?: Partial<ConfigOptions>) => ConfigOptions;
  import: (factories: FactoriesInput, options?: ImportOptions) => void;
  create: (factories?: FactoriesInput, config?: Partial<ConfigOptions>) => MathTSInstance;
  factory: typeof factory;
  typed: typeof typedFunction & { isTypedFunction?: (value: unknown) => boolean };

  // Error types
  ArgumentsError: typeof ArgumentsError;
  DimensionError: typeof DimensionError;
  IndexError: typeof IndexError;

  // Expression namespace
  expression: {
    transform: Record<string, unknown>;
    mathWithTransform: {
      config: (config?: Partial<ConfigOptions>) => ConfigOptions;
      [key: string]: unknown;
    };
  };

  // Type namespace
  type?: Record<string, unknown>;

  // Event emitter methods
  on: (event: string, callback: (...args: unknown[]) => void) => MathTSInstance;
  off: (event: string, callback: (...args: unknown[]) => void) => MathTSInstance;
  once: (event: string, callback: (...args: unknown[]) => void) => MathTSInstance;
  emit: (event: string, ...args: unknown[]) => MathTSInstance;

  // Additional dynamically added functions
  [key: string]: unknown;
}

/**
 * Input type for factories
 */
export type FactoriesInput =
  | Record<string, FactoryFunction | LegacyFactory>
  | Array<FactoryFunction | LegacyFactory>
  | FactoryFunction
  | LegacyFactory;

export type { ImportOptions };

/**
 * Type for lazy typed function
 */
interface LazyTyped {
  (...args: unknown[]): unknown;
  isTypedFunction?: (value: unknown) => boolean;
}

/** Bind the host's event emitter and synchronous configuration scope to the instance loader. */
export function bindFactoryCreator(
  mixin: <T extends object>(target: T) => T,
  runWithConfig: <T>(config: Partial<ConfigOptions>, fn: () => T) => T
) {
  /**
   * Create a mathjs instance from given factory functions and optionally config
   *
   * Usage:
   *
   *     const math1 = create({ createAdd, createMultiply, ...})
   *     const config = { number: 'BigNumber' }
   *     const math2 = create(all, config)
   *
   * @param factories An object with factory functions.
   *                  The object can contain nested objects,
   *                  all nested objects will be flattened.
   * @param config    Available options:
   *                  {number} relTol
   *                    Minimum relative difference between two
   *                    compared values, used by all comparison functions.
   *                  {number} absTol
   *                    Minimum absolute difference between two
   *                    compared values, used by all comparison functions.
   *                  {string} matrix
   *                    A string 'Matrix' (default) or 'Array'.
   *                  {string} number
   *                    A string 'number' (default), 'BigNumber', or 'Fraction'
   *                  {number} precision
   *                    The number of significant digits for BigNumbers.
   *                    Not applicable for Numbers.
   *                  {boolean} predictable
   *                    Predictable output type of functions. When true,
   *                    output type depends only on the input types. When
   *                    false (default), output type can vary depending
   *                    on input values. For example `math.sqrt(-4)`
   *                    returns `complex('2i')` when predictable is false, and
   *                    returns `NaN` when true.
   *                  {string} randomSeed
   *                    Random seed for seeded pseudo random number generator.
   *                    Set to null to randomly seed.
   * @returns Returns a bare-bone math.js instance containing
   *          functions:
   *          - `import` to add new functions
   *          - `config` to change configuration
   *          - `on`, `off`, `once`, `emit` for events
   */
  function create(factories?: FactoriesInput, config?: Partial<ConfigOptions>): MathTSInstance;
  // The compatibility bridge supplies its owned constructors and identifies the factories
  // whose functions need the native config scope at invocation time.
  function create(
    factories?: FactoriesInput,
    config?: Partial<ConfigOptions>,
    selfScoped: WeakSet<object> | undefined = undefined,
    importedFactories: Record<string, FactoryFunction | LegacyFactory> = {},
    scopeFactoryOutput?: (factory: FactoryFunction) => boolean
  ): MathTSInstance {
    const configInternal: ConfigOptions = Object.assign({}, DEFAULT_CONFIG, config);

    // simple test for ES5 support
    if (typeof Object.create !== 'function') {
      throw new Error(
        'ES5 not supported by this JavaScript engine. ' +
          'Please load the es5-shim and es5-sham library for compatibility.'
      );
    }

    // create the mathjs instance
    const math = mixin({
      // only here for backward compatibility for legacy factory functions
      isNumber,
      isComplex,
      isBigNumber,
      isBigInt,
      isFraction,
      isUnit,
      isString,
      isArray,
      isMatrix,
      isCollection,
      isDenseMatrix,
      isSparseMatrix,
      isRange,
      isIndex,
      isBoolean,
      isResultSet,
      isHelp,
      isFunction,
      isDate,
      isRegExp,
      isObject,
      isMap,
      isPartitionedMap,
      isObjectWrappingMap,
      isNull,
      isUndefined,

      isAccessorNode,
      isArrayNode,
      isAssignmentNode,
      isBlockNode,
      isConditionalNode,
      isConstantNode,
      isFunctionAssignmentNode,
      isFunctionNode,
      isIndexNode,
      isNode,
      isObjectNode,
      isOperatorNode,
      isParenthesisNode,
      isRangeNode,
      isRelationalNode,
      isSymbolNode,

      isChain,
    }) as MathTSInstance;

    // load config function and apply provided config
    math.config = configFactory(configInternal, math.emit);

    math.expression = {
      transform: {},
      mathWithTransform: {
        config: math.config,
      },
    };

    // cached factories and instances used by function load
    const legacyFactories: LegacyFactory[] = [];
    const legacyInstances: unknown[] = [];

    /**
     * Load a function or data type from a factory.
     * If the function or data type already exists, the existing instance is
     * returned.
     * @param factory The factory function or object
     * @returns The created instance
     */
    function load(factory: FactoryFunction | LegacyFactory | Record<string, unknown>): unknown {
      if (isFactory(factory)) {
        return factory(math);
      }

      const factoryObj = factory as Record<string, unknown>;
      const firstProperty = factoryObj[Object.keys(factoryObj)[0]];
      if (isFactory(firstProperty)) {
        return firstProperty(math);
      }

      if (!isLegacyFactory(factory)) {
        console.warn(
          'Factory object with properties `type`, `name`, and `factory` expected',
          factory
        );
        throw new Error('Factory object with properties `type`, `name`, and `factory` expected');
      }

      const legacyFactory = factory as LegacyFactory;
      const index = legacyFactories.indexOf(legacyFactory);
      let instance: unknown;
      if (index === -1) {
        // doesn't yet exist
        if (legacyFactory.math === true) {
          // pass with math namespace
          instance = legacyFactory.factory(math.type, configInternal, load, math.typed, math);
        } else {
          instance = legacyFactory.factory(math.type, configInternal, load, math.typed);
        }

        // append to the cache
        legacyFactories.push(legacyFactory);
        legacyInstances.push(instance);
      } else {
        // already existing function, return the cached instance
        instance = legacyInstances[index];
      }

      return instance;
    }

    // load the import function
    function lazyTyped(...args: unknown[]): unknown {
      return (math.typed as (...args: unknown[]) => unknown).apply(math.typed, args);
    }
    (lazyTyped as LazyTyped).isTypedFunction = (
      typedFunction as { isTypedFunction?: (value: unknown) => boolean }
    ).isTypedFunction;

    const scopedFunctions = new WeakSet<object>();
    const instantiateFactory = (resolve: () => unknown, factory?: FactoryFunction): unknown => {
      const value = runWithConfig(configInternal, resolve);
      if (
        typeof value !== 'function' ||
        scopedFunctions.has(value) ||
        selfScoped?.has(value) ||
        (factory && scopeFactoryOutput?.(factory) === false)
      )
        return value;

      const scoped = new Proxy(value, {
        apply(target, receiver, args) {
          return runWithConfig(configInternal, () => Reflect.apply(target, receiver, args));
        },
      });
      scopedFunctions.add(scoped);
      return scoped;
    };

    const internalImport = importFactory(
      lazyTyped as unknown as TypedFunction,
      load,
      math,
      importedFactories as Record<string, FactoryFunction>,
      instantiateFactory,
      scopeFactoryOutput !== undefined
    );
    math.import = internalImport;

    // listen for changes in config, import all functions again when changed
    // TODO: move this listener into the import function?
    math.on('config', () => {
      Object.values(importedFactories).forEach((factory) => {
        if (factory && factory.meta && factory.meta.recreateOnConfigChange) {
          // FIXME: only re-create when the current instance is the same as was initially created
          // delete the functions/constants before importing them again
          const name = ('fn' in factory ? factory.fn : '') || factory.name;
          delete math[name];
          delete math.expression.transform[name];
          delete math.expression.mathWithTransform[name];

          const formerly = factory.meta.formerly as string | undefined;
          if (formerly) {
            delete math[formerly];
            delete math.expression.transform[formerly];
            delete math.expression.mathWithTransform[formerly];
          }

          internalImport(factory, { override: true });
        }
      });
    });

    // the create function exposed on the mathjs instance is bound to
    // the factory functions passed before. Binding fixes `factories`, so the
    // bound function's runtime signature is `(config?) => MathTSInstance`; the
    // public `create` field keeps the general signature, hence the cast.
    math.create = create.bind(null, factories) as unknown as MathTSInstance['create'];

    // export factory function
    math.factory = factory;

    // import the factory functions like createAdd as an array instead of object,
    // else they will get a different naming (`createAdd` instead of `add`).
    if (factories) {
      math.import(
        Object.values(deepFlatten(factories as Record<string, unknown>)) as FactoriesInput
      );
    }

    math.ArgumentsError = ArgumentsError;
    math.DimensionError = DimensionError;
    math.IndexError = IndexError;

    return math;
  }

  return create;
}
