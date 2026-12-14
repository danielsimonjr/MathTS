/**
 * mathjs 15.3.0 evaluates parsed AST nodes via factory `node._compile(math, argNames)`,
 * not the standalone tree-walking compiler in `expression/src/compiler/compile.ts`.
 * Symbol resolution there uses `name in math` + `getSafeProperty`, so forbidden names
 * like bare `constructor` throw "No access to property" instead of "Undefined symbol"
 * (#1777).
 *
 * `node.compile()` binds the parse-time `parseScope`, which is a subset of the live
 * instance namespace. Compat compiles against `mathWithTransform` so `reviver`, `parse`,
 * and imported names match mathjs.
 */

import type { CompiledExpression, MathNode } from '@danielsimonjr/mathts-expression';
import { keywords } from '@danielsimonjr/mathts-expression';
import type { PhysicsEvaluateOptions } from '@danielsimonjr/mathts-functions';
import { createMap } from '@danielsimonjr/mathts-core/internal';
import { remapMathjsSandboxEvaluateError } from '../errors/mathjs-sandbox-errors.js';
import { binaryNumberFastPathOf } from '../dispatch/number-fast-path.js';

type ScopedParse = (expr: string) => MathNode;

type TreeCompile = (expr: string, options?: PhysicsEvaluateOptions) => CompiledExpression;

/** Factory AST node with `_compile` (not on the public MathNode type). */
type FactoryCompileNode = MathNode & {
  isSymbolNode?: boolean;
  isAssignmentNode?: boolean;
  name?: string;
  value?: FactoryCompileNode;
  _compile(
    math: Record<string, unknown>,
    argNames: Record<string, boolean>
  ): (scope: Map<string, unknown>, args: Record<string, unknown>, context: unknown) => unknown;
};

type UnitConstructor = {
  new (value: null, name: string): unknown;
  isValuelessUnit?: (name: string) => boolean;
};

/** Parse/compile entry points wired from {@link wireMathjsInstanceApi}. */
export interface CompatExpressionCompileApi {
  parse: ScopedParse;
  compileTree: TreeCompile;
}

/** mathjs `mathWithTransform` namespace for factory `node._compile` (#1777). */
export interface CompatFactoryCompileContext {
  mathWithTransform: Record<string, unknown>;
  /** Built-in names hidden from the user expression scope but retained for wiring. */
  hiddenNames?: ReadonlySet<string>;
  /** `Unit` is excluded from `mathWithTransform` keys but required for valueless units (`chain`, …). */
  unitCtor?: unknown;
  /** Resolves inherited API names (e.g. lazy `besselJ0`) like mathjs `name in math`. */
  instance?: Record<string, unknown>;
  /** Post-process compiled literal results (Fraction number mode, …). */
  normalizeValue?: (value: unknown) => unknown;
}

function resolveInheritedInstanceBinding(
  instance: Record<string, unknown>,
  key: string
): unknown | undefined {
  if (Object.hasOwn(instance, key)) return undefined;
  let proto: unknown = Object.getPrototypeOf(instance);
  while (proto !== null && proto !== Object.prototype) {
    if (Object.hasOwn(proto as object, key)) {
      return (proto as Record<string, unknown>)[key];
    }
    proto = Object.getPrototypeOf(proto);
  }
  return undefined;
}

const compileScopeCache = new WeakMap<Record<string, unknown>, Record<string, unknown>>();

/** Namespace passed to `node._compile` (mathjs binds the live instance, not parseScope). */
export function compileScopeForFactoryCompile(
  mathWithTransform: Record<string, unknown>,
  unitCtor?: unknown,
  instance?: Record<string, unknown>,
  hiddenNames?: ReadonlySet<string>
): Record<string, unknown> {
  if (instance === undefined) {
    const cached = compileScopeCache.get(mathWithTransform);
    if (cached !== undefined) return cached;
  }
  const withUnit =
    unitCtor === undefined
      ? mathWithTransform
      : new Proxy(mathWithTransform, {
          get(target, prop, receiver) {
            // The compiler uses Unit internally after checking lexical names with has().
            if (prop === 'Unit') return unitCtor;
            if (
              typeof prop === 'string' &&
              hiddenNames?.has(prop) &&
              !Object.hasOwn(target, prop)
            ) {
              return undefined;
            }
            return Reflect.get(target, prop, receiver);
          },
          has(target, prop) {
            if (
              typeof prop === 'string' &&
              hiddenNames?.has(prop) &&
              !Object.hasOwn(target, prop)
            ) {
              return false;
            }
            if (prop === 'Unit') return true;
            return Reflect.has(target, prop);
          },
        });
  if (instance === undefined) {
    compileScopeCache.set(mathWithTransform, withUnit);
    return withUnit;
  }
  const unitClass = unitCtor as UnitConstructor | undefined;
  const instanceOverrides = new Set(['createUnit', 'unit']);
  const wrapped = new Proxy(withUnit, {
    has(target, prop) {
      if (prop === 'chain' || prop === 'import') return false;
      if (typeof prop !== 'string') return Reflect.has(target, prop);
      if (hiddenNames?.has(prop) && !Object.hasOwn(mathWithTransform, prop)) return false;
      if (Reflect.has(target, prop)) return true;
      if (unitClass?.isValuelessUnit?.(prop)) return false;
      return resolveInheritedInstanceBinding(instance, prop) !== undefined;
    },
    get(target, prop, receiver) {
      if (prop === 'Unit') return unitCtor;
      if (prop === 'chain' || prop === 'import') return undefined;
      if (
        typeof prop === 'string' &&
        hiddenNames?.has(prop) &&
        !Object.hasOwn(mathWithTransform, prop)
      ) {
        return undefined;
      }
      if (
        typeof prop === 'string' &&
        instanceOverrides.has(prop) &&
        typeof (instance as Record<string, unknown>)[prop] === 'function'
      ) {
        return asMathjsExpressionScopeValue((instance as Record<string, unknown>)[prop]);
      }
      if (Reflect.has(target, prop)) return Reflect.get(target, prop, receiver);
      if (typeof prop === 'string') {
        const inherited = resolveInheritedInstanceBinding(instance, prop);
        if (inherited !== undefined) return asMathjsExpressionScopeValue(inherited);
      }
      return Reflect.get(target, prop, receiver);
    },
  });
  return wrapped;
}

const scopeFnWrapperCache = new WeakMap<(...args: never[]) => unknown, unknown>();
const scopeFnUnwrapMap = new WeakMap<object, unknown>();

/** Unwrap a proxy created by {@link asMathjsExpressionScopeValue} back to its original function. */
export function unwrapMathjsExpressionScopeValue(value: unknown): unknown {
  if (value !== null && (typeof value === 'function' || typeof value === 'object')) {
    return scopeFnUnwrapMap.get(value) ?? value;
  }
  return value;
}

/**
 * mathjs security tests require every `mathWithTransform` function to satisfy
 * `fn.prototype.constructor === fn` without mutating the shared function object.
 */
export function asMathjsExpressionScopeValue(value: unknown): unknown {
  if (typeof value !== 'function') return value;
  const fn = value as ((...args: never[]) => unknown) & {
    prototype?: { constructor?: unknown };
  };
  let ownProto: { constructor?: unknown } | undefined;
  try {
    ownProto = fn.prototype;
  } catch {
    return fn;
  }
  if (ownProto?.constructor === fn) return fn;
  const cached = scopeFnWrapperCache.get(fn);
  if (cached !== undefined) return cached;
  // Two numbers get the result of `fn` here: forwarding them through `arguments` would
  // cost more than the operation itself (#2757, see registerBinaryNumberFastPath).
  const binary = binaryNumberFastPathOf(fn);
  function scopeFn(this: unknown, a?: unknown, b?: unknown): unknown {
    if (new.target !== undefined) {
      return Reflect.construct(
        fn as unknown as new (...args: unknown[]) => object,
        Array.prototype.slice.call(arguments),
        new.target === scopeFn ? (fn as unknown as new (...args: unknown[]) => object) : new.target
      );
    }
    const argc = arguments.length;
    if (argc === 2) {
      if (binary !== undefined && typeof a === 'number' && typeof b === 'number') {
        return binary(a, b);
      }
      return (fn as (x: unknown, y: unknown) => unknown).call(this, a, b);
    }
    if (argc === 1) return (fn as (x: unknown) => unknown).call(this, a);
    if (argc === 0) return (fn as () => unknown).call(this);
    return fn.apply(this, Array.prototype.slice.call(arguments) as never[]);
  }
  const descriptors = Object.getOwnPropertyDescriptors(fn);
  delete descriptors.prototype;
  Object.defineProperties(scopeFn, descriptors);
  scopeFnWrapperCache.set(fn, scopeFn);
  scopeFnUnwrapMap.set(scopeFn, fn);
  return scopeFn;
}

function validateScope(scope: Map<string, unknown>): void {
  for (const symbol of keywords) {
    if (scope.has(symbol)) {
      throw new Error('Scope contains an illegal symbol, "' + symbol + '" is a reserved keyword');
    }
  }
}

/**
 * Make `compile()` of every node of one compat instance run the mathjs path: factory
 * `_compile` against the live `mathWithTransform` of the instance (#1786).
 *
 * The override sits on the prototype of the instance's `Node` base class, as in mathjs,
 * where `Node.prototype.compile` closes over `mathWithTransform`. Nothing is defined on a
 * node itself: an own `compile`, `map` or `_compile` on a node is a ghosted method, which
 * the member-access rules refuse (`parse("x").map(f)` inside an expression).
 * `Node.prototype.evaluate` calls `this.compile()`, so it follows.
 */
export function installCompatNodeCompile(
  NodeBase: { prototype: object },
  getCtx: () => CompatFactoryCompileContext
): void {
  Object.defineProperty(NodeBase.prototype, 'compile', {
    value: function compile(this: MathNode): CompiledExpression {
      return compileParsedFactoryNode(this, getCtx());
    },
    writable: true,
    configurable: true,
    enumerable: false,
  });
}

/** Compile a parsed AST with mathjs factory `_compile` (#1777). */
export function compileParsedFactoryNode(
  node: MathNode,
  ctx: CompatFactoryCompileContext
): CompiledExpression {
  const math = compileScopeForFactoryCompile(
    ctx.mathWithTransform,
    ctx.unitCtor,
    ctx.instance,
    ctx.hiddenNames
  );
  const factoryNode = node as FactoryCompileNode;
  const evalFn = factoryNode._compile.call(node, math, {});
  const unitCtor = ctx.unitCtor as UnitConstructor | undefined;
  const symbolName =
    factoryNode.isSymbolNode === true && typeof factoryNode.name === 'string'
      ? factoryNode.name
      : undefined;
  const context: unknown = null;
  const args: Record<string, unknown> = {};
  return {
    evaluate(scope?: Record<string, unknown>): unknown {
      const s = createMap(scope) as Map<string, unknown>;
      validateScope(s);
      if (
        symbolName !== undefined &&
        !s.has(symbolName) &&
        !(symbolName in math) &&
        !Object.hasOwn(ctx.mathWithTransform, symbolName) &&
        unitCtor !== undefined &&
        typeof unitCtor.isValuelessUnit === 'function' &&
        unitCtor.isValuelessUnit(symbolName)
      ) {
        return new unitCtor(null, symbolName);
      }
      try {
        const value = evalFn(s, args, context);
        return ctx.normalizeValue === undefined ? value : ctx.normalizeValue(value);
      } catch (error) {
        remapMathjsSandboxEvaluateError(error);
      }
    },
  };
}

/** Evaluate one expression string via factory `node._compile` / compat preprocess (#1777, #1786). */
export function evaluateWithMathjsFactoryCompile(
  api: CompatExpressionCompileApi,
  expr: string,
  scope: Record<string, unknown> | undefined,
  options: PhysicsEvaluateOptions | undefined,
  mathjsPolicy: boolean,
  ctx: CompatFactoryCompileContext
): unknown {
  const input = expr;
  if (!mathjsPolicy) {
    return api.compileTree(input, options).evaluate(scope);
  }
  const node = api.parse(input);
  try {
    return compileParsedFactoryNode(node, ctx).evaluate(scope);
  } catch (error) {
    remapMathjsSandboxEvaluateError(error);
  }
}

/** Compile one expression under the mathjs compile path (#1777). */
export function compileWithMathjsFactory(
  api: CompatExpressionCompileApi,
  expr: string,
  options: PhysicsEvaluateOptions | undefined,
  mathjsPolicy: boolean,
  ctx: CompatFactoryCompileContext
): CompiledExpression {
  const input = expr;
  if (!mathjsPolicy) {
    return api.compileTree(input, options);
  }
  return compileParsedFactoryNode(api.parse(input), ctx);
}
