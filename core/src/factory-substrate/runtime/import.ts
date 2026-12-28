import type { TypedFunction } from '@danielsimonjr/mathts-typed-function';
import {
  isBigNumber,
  isComplex,
  isFraction,
  isMatrix,
  isObject,
  isUnit,
} from '../predicates/factory-guards.js';
import { isFactory, stripOptionalNotation, FactoryFunction, FactoryMeta } from './factory.js';
import { hasOwnProperty, lazy } from '../../collections/object.js';
import { ArgumentsError } from '../../error/index.js';

/**
 * A module namespace or plain object of functions and factories passed to `import`.
 * Arrays of these objects are accepted by the same call.
 */
export type ImportObject = Record<string, unknown>;

/**
 * Options for the import function
 */
export interface ImportOptions {
  /** If true, existing functions will be overwritten. False by default. */
  override?: boolean;
  /** If true, the function will not throw errors on duplicates or invalid types. False by default. */
  silent?: boolean;
  /** If true, the functions will be wrapped in a wrapper function which converts data types. */
  wrap?: boolean;
}

/**
 * A function with an optional typed-function signature
 */
interface FunctionWithSignature {
  (...args: unknown[]): unknown;
  signature?: string;
  transform?: (...args: unknown[]) => unknown;
}

/**
 * The math namespace object that functions are imported into
 */
interface MathNamespace {
  [key: string]: unknown;
  expression: {
    transform: Record<string, unknown>;
    mathWithTransform: Record<string, unknown>;
  };
  Unit?: {
    isValuelessUnit: (name: string) => boolean;
  };
  emit: (event: string, name: string, resolver: () => unknown) => void;
}

/**
 * A value that can be imported into the math namespace
 */
type ImportableValue =
  ((...args: unknown[]) => unknown) | number | string | boolean | null | object | unknown[];

/**
 * Tells whether `name` is a property of `target`, own or inherited, excluding the
 * members of `Object.prototype`. A compat instance keeps most names on prototype
 * levels below the instance (#1200), so an own-key check misses them.
 *
 * @param target - The namespace.
 * @param name - The name.
 * @returns True when an object in the chain of `target` above `Object.prototype` has `name`.
 */
function hasInheritedOrOwn(target: object, name: string): boolean {
  for (
    let o: object | null = target;
    o !== null && o !== Object.prototype;
    o = Object.getPrototypeOf(o) as object | null
  ) {
    if (hasOwnProperty(o, name)) return true;
  }
  return false;
}

/**
 * Create the `import` function for a math.js instance.
 *
 * The created function adds functions, values and factories to `math`.
 * Factory context is opt-in so existing instantiation callbacks keep their call shape.
 */
export const publicImportFactory = importFactory<ImportDispatcher>;

/** Both the registry and the lazy loader can create and merge signed functions. */
interface ImportDispatcher {
  (name: string, signatures: TypedFunction['signatures']): unknown;
  (existing: TypedFunction, incoming: TypedFunction): unknown;
  isTypedFunction: (value: unknown) => boolean;
}

/** Build an importer for the lazy loader or the complete public registry. */
export function importFactory<T extends ImportDispatcher>(
  typed: T,
  _load: (factory: FactoryFunction) => unknown,
  math: MathNamespace,
  importedFactories: Record<string, FactoryFunction>,
  instantiateFactory?: (resolve: () => unknown, factory?: FactoryFunction) => unknown,
  includeFactoryContext = false
): (functions: unknown, options?: ImportOptions) => void {
  /**
   * Import functions from an object or a module.
   *
   * This function is only available on a mathjs instance created using `create`.
   *
   * Syntax:
   *
   *    math.import(functions)
   *    math.import(functions, options)
   *
   * Where:
   *
   * - `functions: Object`
   *   An object with functions or factories to be imported.
   * - `options: Object` An object with import options. Available options:
   *   - `override: boolean`
   *     If true, existing functions will be overwritten. False by default.
   *   - `silent: boolean`
   *     If true, the function will not throw errors on duplicates or invalid
   *     types. False by default.
   *   - `wrap: boolean`
   *     If true, the functions will be wrapped in a wrapper function
   *     which converts data types like Matrix to primitive data types like Array.
   *     The wrapper is needed when extending math.js with libraries which do not
   *     support these data type. False by default.
   *
   * Examples:
   *
   *    import { create, all } from 'mathjs'
   *    import * as numbers from 'numbers'
   *
   *    // create a mathjs instance
   *    const math = create(all)
   *
   *    // define new functions and variables
   *    math.import({
   *      myvalue: 42,
   *      hello: function (name) {
   *        return 'hello, ' + name + '!'
   *      }
   *    })
   *
   *    // use the imported function and variable
   *    math.myvalue * 2               // 84
   *    math.hello('user')             // 'hello, user!'
   *
   *    // import the npm module 'numbers'
   *    // (must be installed first with `npm install numbers`)
   *    math.import(numbers, {wrap: true})
   *
   *    math.fibonacci(7) // returns 13
   *
   * @param functions - Object or array with functions to be imported.
   * @param options - Optional. Import options.
   */
  function mathImport(functions: unknown, options?: ImportOptions): void {
    const num = arguments.length;
    if (num !== 1 && num !== 2) {
      throw new ArgumentsError('import', num, 1, 2);
    }

    const opts: ImportOptions = options || {};

    function flattenImports(
      flatValues: Record<string, unknown>,
      value: unknown,
      name: string | undefined
    ): void {
      if (Array.isArray(value)) {
        value.forEach((item) => flattenImports(flatValues, item, undefined));
      } else if (isObject(value) || isModule(value)) {
        const objValue = value as Record<string, unknown>;
        for (const propName in objValue) {
          if (hasOwnProperty(objValue, propName)) {
            flattenImports(flatValues, objValue[propName], propName);
          }
        }
      } else if (isFactory(value) || name !== undefined) {
        let flatName = name as string;
        if (isFactory(value)) {
          flatName = isTransformFunctionFactory(value) ? `${value.fn}.transform` : value.fn;
        }

        // we allow importing the same function twice if it points to the same implementation
        if (
          hasOwnProperty(flatValues, flatName) &&
          flatValues[flatName] !== value &&
          !opts.silent
        ) {
          throw new Error('Cannot import "' + flatName + '" twice');
        }

        flatValues[flatName] = value;
      } else {
        if (!opts.silent) {
          throw new TypeError('Factory, Object, or Array expected');
        }
      }
    }

    const flatValues: Record<string, unknown> = {};
    flattenImports(flatValues, functions, undefined);

    for (const name in flatValues) {
      if (hasOwnProperty(flatValues, name)) {
        // console.log('import', name)
        const value = flatValues[name];

        if (isFactory(value)) {
          // we ignore name here and enforce the name of the factory
          // maybe at some point we do want to allow overriding it
          // in that case we can implement an option overrideFactoryNames: true
          _importFactory(value, opts);
        } else if (isSupportedType(value)) {
          _import(name, value as ImportableValue, opts);
        } else {
          if (!opts.silent) {
            throw new TypeError('Factory, Object, or Array expected');
          }
        }
      }
    }
  }

  /**
   * Add a property to the math namespace
   * @param name - The name of the property to add
   * @param value - The value to add
   * @param options - Import options
   * @private
   */
  function _import(name: string, value: ImportableValue, options: ImportOptions): void {
    let importValue: unknown = value;
    if (options.wrap && typeof importValue === 'function') {
      // create a wrapper around the function
      importValue = _wrap(importValue as FunctionWithSignature);
    }

    // turn a plain function with a typed-function signature into a typed-function
    if (hasTypedFunctionSignature(importValue)) {
      const fnWithSig = importValue as FunctionWithSignature;
      importValue = typed(name, {
        [fnWithSig.signature as string]: fnWithSig,
      });
    }

    const existingValue = math[name];
    let canImport = false;

    if (typed.isTypedFunction(existingValue) && typed.isTypedFunction(importValue)) {
      const typedImportValue = importValue as TypedFunction;
      if (options.override) {
        // give the typed function the right name
        importValue = typed(name, typedImportValue.signatures);
      } else {
        // merge the existing and typed function
        importValue = typed(existingValue as TypedFunction, typedImportValue);
      }
      canImport = true;
    } else {
      const isDefined = existingValue !== undefined;
      const isValuelessUnit = math.Unit?.isValuelessUnit(name);
      if (!isDefined && !isValuelessUnit) {
        canImport = true;
      } else if (options.override) {
        canImport = true;
      }
    }

    if (canImport) {
      if (hasInheritedOrOwn(math, name)) {
        math[name] = importValue;
      } else {
        Object.defineProperty(math, name, {
          value: importValue,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }
      delete importedFactories[name];

      _importTransform(name, importValue);
      math.emit('import', name, function resolver() {
        return importValue;
      });
    } else if (!options.silent) {
      throw new Error('Cannot import "' + name + '": already exists');
    }
  }

  function _importTransform(name: string, value: unknown): void {
    const valueWithTransform = value as { transform?: (...args: unknown[]) => unknown };
    if (valueWithTransform && typeof valueWithTransform.transform === 'function') {
      math.expression.transform[name] = valueWithTransform.transform;
      if (allowedInExpressions(name)) {
        math.expression.mathWithTransform[name] = valueWithTransform.transform;
      }
    } else {
      // remove existing transform
      delete math.expression.transform[name];
      if (allowedInExpressions(name)) {
        math.expression.mathWithTransform[name] = value;
      }
    }
  }

  function _deleteTransform(name: string): void {
    delete math.expression.transform[name];
    if (allowedInExpressions(name)) {
      math.expression.mathWithTransform[name] = math[name];
    } else {
      delete math.expression.mathWithTransform[name];
    }
  }

  /**
   * Create a wrapper around a function which converts the arguments
   * to their primitive values (like convert a Matrix to Array)
   * @param fn - The function to wrap
   * @returns The wrapped function
   * @private
   */
  function _wrap(fn: FunctionWithSignature): FunctionWithSignature {
    const wrapper = function wrapper(this: unknown, ...fnArgs: unknown[]): unknown {
      const args: unknown[] = [];
      for (let i = 0, len = fnArgs.length; i < len; i++) {
        const arg = fnArgs[i] as { valueOf?: () => unknown };
        args[i] = arg && arg.valueOf ? arg.valueOf() : arg;
      }
      return fn.apply(math, args);
    };

    if (fn.transform) {
      wrapper.transform = fn.transform;
    }

    return wrapper;
  }

  /**
   * Import an instance of a factory into math.js
   * @param factory - The factory function to import
   * @param options - Import options
   * @param name - Optional custom name (defaults to factory.fn)
   * @private
   */
  function _importFactory(
    factory: FactoryFunction,
    options: ImportOptions,
    name: string = factory.fn
  ): void {
    if (name.includes('.')) {
      throw new Error(
        'Factory name should not contain a nested path. ' + 'Name: ' + JSON.stringify(name)
      );
    }

    const namespace: Record<string, unknown> = isTransformFunctionFactory(factory)
      ? math.expression.transform
      : math;

    const existingTransform = name in math.expression.transform;
    const existing = hasInheritedOrOwn(namespace, name) ? namespace[name] : undefined;

    const resolve = function (): unknown {
      // collect all dependencies, handle finding both functions and classes and other special cases
      const dependencies: Record<string, unknown> = {};
      factory.dependencies.map(stripOptionalNotation).forEach((dependency) => {
        if (dependency.includes('.')) {
          throw new Error(
            'Factory dependency should not contain a nested path. ' +
              'Name: ' +
              JSON.stringify(dependency)
          );
        }

        if (dependency === 'math') {
          dependencies.math = math;
        } else if (dependency === 'mathWithTransform') {
          dependencies.mathWithTransform = math.expression.mathWithTransform;
        } else if (dependency === 'classes') {
          // special case for json reviver
          dependencies.classes = math;
        } else {
          dependencies[dependency] = math[dependency];
        }
      });

      const instance = /* #__PURE__ */ factory(dependencies);

      const instanceWithTransform = instance as { transform?: (...args: unknown[]) => unknown };
      if (instanceWithTransform && typeof instanceWithTransform.transform === 'function') {
        throw new Error(
          'Transforms cannot be attached to factory functions. ' +
            'Please create a separate function for it with export const path = "expression.transform"'
        );
      }

      if (existing === undefined || options.override) {
        return instance;
      }

      if (typed.isTypedFunction(existing) && typed.isTypedFunction(instance)) {
        // merge the existing and new typed function
        return typed(existing as TypedFunction, instance as TypedFunction);
      }

      if (options.silent) {
        // keep existing, ignore imported function
        return existing;
      } else {
        throw new Error('Cannot import "' + name + '": already exists');
      }
    };

    const resolver = instantiateFactory
      ? () =>
          includeFactoryContext ? instantiateFactory(resolve, factory) : instantiateFactory(resolve)
      : resolve;

    const meta = factory.meta as FactoryMeta | undefined;
    const former = (meta?.formerly as string | undefined) ?? '';
    const needsTransform =
      isTransformFunctionFactory(factory) || factoryAllowedInExpressions(factory);
    const withTransform = math.expression.mathWithTransform;

    if (!meta || meta.lazy !== false) {
      lazy(namespace, name, resolver);
      if (former) lazy(namespace, former, resolver);

      // FIXME: remove the `if (existing &&` condition again. Can we make sure subset is loaded before subset.transform? (Name collision, and no dependencies between the two)
      if (existing && existingTransform) {
        _deleteTransform(name);
        if (former) _deleteTransform(former);
      } else {
        if (needsTransform) {
          lazy(withTransform, name, () => namespace[name]);
          if (former) lazy(withTransform, former, () => namespace[name]);
        }
      }
    } else {
      namespace[name] = resolver();
      if (former) namespace[former] = namespace[name];

      // FIXME: remove the `if (existing &&` condition again. Can we make sure subset is loaded before subset.transform? (Name collision, and no dependencies between the two)
      if (existing && existingTransform) {
        _deleteTransform(name);
        if (former) _deleteTransform(former);
      } else {
        if (needsTransform) {
          lazy(withTransform, name, () => namespace[name]);
          if (former) lazy(withTransform, former, () => namespace[name]);
        }
      }
    }

    // TODO: improve factories, store a list with imports instead which can be re-played
    importedFactories[name] = factory;

    math.emit('import', name, resolver);
  }

  /**
   * Check whether given object is a type which can be imported
   * @param object - The object to check
   * @returns true if the object can be imported
   * @private
   */
  function isSupportedType(object: unknown): object is ImportableValue {
    return (
      typeof object === 'function' ||
      typeof object === 'number' ||
      typeof object === 'string' ||
      typeof object === 'boolean' ||
      object === null ||
      isUnit(object) ||
      isComplex(object) ||
      isBigNumber(object) ||
      isFraction(object) ||
      isMatrix(object) ||
      Array.isArray(object)
    );
  }

  function isModule(object: unknown): object is Record<string, unknown> {
    return (
      typeof object === 'object' &&
      object !== null &&
      (object as Record<symbol, unknown>)[Symbol.toStringTag] === 'Module'
    );
  }

  function hasTypedFunctionSignature(fn: unknown): fn is FunctionWithSignature {
    return typeof fn === 'function' && typeof (fn as FunctionWithSignature).signature === 'string';
  }

  function allowedInExpressions(name: string): boolean {
    return !hasOwnProperty(unsafe, name);
  }

  function factoryAllowedInExpressions(factory: FactoryFunction): boolean {
    const meta = factory.meta as FactoryMeta | undefined;
    return (
      !factory.fn.includes('.') && // FIXME: make checking on path redundant, check on meta data instead
      !hasOwnProperty(unsafe, factory.fn) &&
      (!meta || !meta.isClass)
    );
  }

  function isTransformFunctionFactory(factory: FactoryFunction): boolean {
    const meta = factory.meta as FactoryMeta | undefined;
    return meta?.isTransformFunction === true;
  }

  // namespaces and functions not available in the parser for safety reasons
  const unsafe = {
    expression: true,
    type: true,
    docs: true,
    error: true,
    json: true,
    chain: true, // chain method not supported. Note that there is a unit chain too.
  };

  return mathImport;
}
