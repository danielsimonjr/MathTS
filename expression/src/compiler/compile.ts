import {
  NATIVE_MATRIX_BRAND,
  ObjectWrappingMap,
  PartitionedMap,
} from '@danielsimonjr/mathts-core/internal';
/**
 * Tree-walking AST compiler/evaluator for MathTS expressions.
 *
 * This module provides a standalone evaluator that walks parsed AST nodes
 * and evaluates them against a math scope. It does not depend on the
 * factory-injected _compile methods on each Node, making it usable
 * without bootstrapping the full mathjs dependency injection system.
 *
 * The scope uses a Map-like interface (has/get/set) consistent with
 * the mathjs scope convention (ObjectWrappingMap, PartitionedMap, etc.).
 *
 * @packageDocumentation
 */

import {
  getSafeProperty,
  setSafeProperty,
  getSafeMethod,
  isSafeProperty,
  isPlainObject,
  assertSandboxReceiver,
  assertParameterCallable,
} from '../sandbox/customs.js';
import { accessFactory } from '../node/subset/access.js';
import { assignFactory } from '../node/subset/assign.js';
import { MAX_COMPILE_DEPTH } from '../sandbox/limits.js';
import { rememberDefinition } from './function-definitions.js';
import { withStackFrame } from './nested-calls.js';
import { testCondition } from './test-condition.js';
import { compileWorksheetNode, matrixLiterals } from './worksheet-nodes.js';
import { worksheetIndexOrigin, shiftIndex } from './index-origin.js';
import { scopeMap, type CompiledNode, type Scope } from './scope-types.js';
import { compileUnitOperand } from './unit-operands.js';
import { isWorksheetNode } from '../node/worksheet-node-shape.js';
import { observeCompiled, observePromise } from '../sandbox/observe-promise.js';
import type { MathNode } from '../node/Node.js';

export { scopeMap };
export type { Scope };

function isScope(value: Scope | Record<string, unknown>): value is Scope {
  return (
    typeof value.has === 'function' &&
    typeof value.get === 'function' &&
    typeof value.set === 'function'
  );
}

/**
 * A compiled expression that can be evaluated with an optional user scope.
 */
export interface CompiledExpression {
  evaluate(scope?: Record<string, unknown> | Scope): unknown;
}

/** A math-namespace function resolved and invoked dynamically at runtime. */
type MathFunction = (...args: unknown[]) => unknown;

/**
 * Duck-typed discriminant flags this tree-walker reads off a parsed node.
 * The compiler dispatches on these `isXxxNode` booleans (the mathjs
 * convention) rather than via instanceof, so the base `MathNode` type does
 * not carry them — they are read through a narrowing cast.
 */
interface NodeFlags {
  isConstantNode?: boolean;
  isSymbolNode?: boolean;
  isOperatorNode?: boolean;
  isFunctionNode?: boolean;
  isParenthesisNode?: boolean;
  isArrayNode?: boolean;
  isAssignmentNode?: boolean;
  isBlockNode?: boolean;
  isConditionalNode?: boolean;
  isObjectNode?: boolean;
  isRangeNode?: boolean;
  isRelationalNode?: boolean;
  isFunctionAssignmentNode?: boolean;
  isAccessorNode?: boolean;
  isIndexNode?: boolean;
}

/**
 * Structural view of an IndexNode that may carry a single object-property
 * access (dot notation), used by accessor/assignment/function-call compilers.
 */
interface ObjectPropertyIndex {
  isObjectProperty?: () => boolean;
  getObjectProperty?: () => string;
}

/**
 * Compile an AST node into a CompiledExpression.
 *
 * @param node - Parsed AST node (from createParse)
 * @param mathScope - Math namespace with functions and constants (e.g., add, sin, pi)
 * @returns CompiledExpression with an evaluate method
 *
 * @example
 * ```ts
 * const node = parse('2 + 3');
 * const compiled = compile(node, { add: (a, b) => a + b });
 * compiled.evaluate(); // 5
 * ```
 */
/** Probe object used at compile time to test whether a static symbol name is safe on plain objects. */
const SAFE_KEY_PROBE: Record<string, unknown> = {};

/** Shared empty object used as placeholder when recycling a pooled FastPlainScope. */
const EMPTY_OBJ: Record<string, unknown> = {};

/** Shared immutable empty args map passed to top-level evaluation (never mutated). */
const EMPTY_ARGS: Record<string, unknown> = Object.freeze({});

/** Shared read-only empty scope for expressions without user scope or scope writes. */
const EMPTY_READONLY_SCOPE: Scope = Object.freeze({
  has(): boolean {
    return false;
  },
  get(): unknown {
    return undefined;
  },
  set(): void {
    throw new Error('Cannot write to read-only empty scope');
  },
});

/**
 * `ObjectWrappingMap` specialization for plain-object scopes (`isPlainObject(obj) && obj !== Object.prototype`).
 * Implements the full `Map`/`Scope` contract while allowing compile-time-verified safe symbol names
 * to read directly after a single prototype check instead of repeating `isSafeProperty` 3x per symbol.
 */
class FastPlainScope extends ObjectWrappingMap<string, unknown> {
  escaped = false;

  constructor(object: Record<string, unknown>) {
    super(object);
  }
}

let poolScope: FastPlainScope | null = new FastPlainScope(EMPTY_OBJ);

interface CompileMeta {
  mayCaptureScope: boolean;
}

let activeCompileMeta: CompileMeta | null = null;

export function compile(node: MathNode, mathScope: Record<string, unknown>): CompiledExpression {
  if (!node || typeof node !== 'object') {
    throw new TypeError(
      'compile: expected a parsed Node; use compileExpression for expression text'
    );
  }
  if (!mathScope || typeof mathScope !== 'object') {
    throw new TypeError(
      'compile: expected a math scope; use compileExpression for the default scope'
    );
  }
  const meta: CompileMeta = { mayCaptureScope: false };
  const prevMeta = activeCompileMeta;
  activeCompileMeta = meta;
  let evalFn: CompiledNode;
  try {
    evalFn = compileNode(node, mathScope, {}, 0);
  } finally {
    activeCompileMeta = prevMeta;
  }

  if (!meta.mayCaptureScope) {
    return {
      evaluate(userScope?: Record<string, unknown> | Scope): unknown {
        if (!userScope) {
          return evalFn(EMPTY_READONLY_SCOPE, EMPTY_ARGS, undefined);
        }
        if (isScope(userScope)) {
          return evalFn(userScope, EMPTY_ARGS, undefined);
        }
        if (isPlainObject(userScope) && userScope !== Object.prototype) {
          let scope: FastPlainScope;
          if (poolScope !== null) {
            scope = poolScope;
            poolScope = null;
            scope.wrappedObject = userScope;
            scope.escaped = false;
          } else {
            scope = new FastPlainScope(userScope);
          }
          try {
            return evalFn(scope, EMPTY_ARGS, undefined);
          } finally {
            if (!scope.escaped) {
              scope.wrappedObject = EMPTY_OBJ;
              poolScope = scope;
            }
          }
        }
        return evalFn(new ObjectWrappingMap(userScope), EMPTY_ARGS, undefined);
      },
    };
  }

  return {
    evaluate(userScope?: Record<string, unknown> | Scope): unknown {
      let scope: Scope;
      if (!userScope) {
        scope = new ObjectWrappingMap({});
      } else if (isScope(userScope)) {
        scope = userScope;
      } else if (isPlainObject(userScope) && userScope !== Object.prototype) {
        scope = new FastPlainScope(userScope);
      } else {
        scope = new ObjectWrappingMap(userScope);
      }
      return evalFn(scope, EMPTY_ARGS, undefined);
    },
  };
}

/**
 * Compile a single AST node into an evaluation function.
 *
 * @param node - AST node
 * @param math - Math namespace
 * @param argNames - Map of argument names (for FunctionAssignment params)
 * @returns Evaluation function
 */
function compileNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  if (depth >= MAX_COMPILE_DEPTH) {
    throw new Error(`expression exceeds compile depth ${MAX_COMPILE_DEPTH}`);
  }
  const nextDepth = depth + 1;
  const n = node as MathNode & NodeFlags & { content?: MathNode };
  // Hot node kinds handle promise observation directly (or never produce promises)
  // to avoid an extra wrapper closure frame per AST node.
  if (n.isConstantNode) {
    return compileConstantNode(node);
  }
  if (n.isParenthesisNode) {
    return compileNode(n.content as MathNode, math, argNames, nextDepth);
  }
  if (n.isSymbolNode) {
    return compileSymbolNode(node, math, argNames);
  }
  if (n.isOperatorNode) {
    return compileOperatorNode(node, math, argNames, nextDepth);
  }
  if (n.isFunctionNode) {
    return compileFunctionNode(node, math, argNames, nextDepth);
  }
  return observeCompiled(compileOtherNode(node, n, math, argNames, nextDepth));
}

function compileOtherNode(
  node: MathNode,
  n: MathNode & NodeFlags & { content?: MathNode },
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  nextDepth: number
): CompiledNode {
  if (n.isArrayNode) {
    return compileArrayNode(node, math, argNames, nextDepth);
  }
  if (n.isAssignmentNode) {
    if (activeCompileMeta !== null) activeCompileMeta.mayCaptureScope = true;
    return compileAssignmentNode(node, math, argNames, nextDepth);
  }
  if (n.isBlockNode) {
    return compileBlockNode(node, math, argNames, nextDepth);
  }
  if (n.isConditionalNode) {
    return compileConditionalNode(node, math, argNames, nextDepth);
  }
  if (n.isObjectNode) {
    return compileObjectNode(node, math, argNames, nextDepth);
  }
  if (n.isRangeNode) {
    return compileRangeNode(node, math, argNames, nextDepth);
  }
  if (n.isRelationalNode) {
    return compileRelationalNode(node, math, argNames, nextDepth);
  }
  if (n.isFunctionAssignmentNode) {
    if (activeCompileMeta !== null) activeCompileMeta.mayCaptureScope = true;
    return compileFunctionAssignmentNode(node, math, argNames, nextDepth);
  }
  if (n.isAccessorNode) {
    return compileAccessorNode(node, math, argNames, nextDepth);
  }
  if (n.isIndexNode) {
    return compileIndexNode(node, math, argNames, nextDepth);
  }
  if (isWorksheetNode(node)) {
    if (activeCompileMeta !== null) activeCompileMeta.mayCaptureScope = true;
    return compileWorksheetNode(node, math, argNames, (child, names) =>
      compileNode(child, math, names, nextDepth)
    );
  }

  throw new Error(`Unknown node type: ${node.type || node.constructor?.name}`);
}

// ---- Individual node compilers ----

function compileConstantNode(node: MathNode): CompiledNode {
  const value = (node as MathNode & { value: unknown }).value;
  if (typeof value === 'object' && value !== null && value instanceof Promise) {
    return function evalConstantPromiseNode() {
      return observePromise(value);
    };
  }
  return function evalConstantNode() {
    return value;
  };
}

function undefinedSymbol(name: string): Error {
  const display = name.length > 100 ? name.slice(0, 100) + '…' : name;
  return new Error(`Undefined symbol "${display}"`);
}

function compileSymbolNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>
): CompiledNode {
  const name = (node as MathNode & { name: string }).name;

  if (argNames[name] === true) {
    // This is a function argument (from FunctionAssignmentNode)
    return function evalSymbolArg(_scope: Scope, args: Record<string, unknown>) {
      return observePromise(args[name]);
    };
  }

  const nameIsSafe = isSafeProperty(SAFE_KEY_PROBE, name);

  // Use Object.prototype.hasOwnProperty to avoid resolving prototype-chain
  // names (e.g. "constructor", "toString") against the math namespace.
  // getSafeProperty enforces the safe-property whitelist on access.
  if (Object.prototype.hasOwnProperty.call(math, name)) {
    if (nameIsSafe) {
      return function evalSymbolNode(scope: Scope) {
        if (scope === EMPTY_READONLY_SCOPE) {
          return observePromise(math[name]);
        }
        if (scope instanceof FastPlainScope) {
          const obj = scope.wrappedObject;
          if (obj.constructor === Object) {
            return observePromise(name in obj ? obj[name] : math[name]);
          }
        }
        if (scope.has(name)) {
          return observePromise(scope.get(name));
        }
        return observePromise(math[name]);
      };
    }
    return function evalSymbolNode(scope: Scope) {
      if (scope.has(name)) {
        return observePromise(scope.get(name));
      }
      // math namespace lookup — direct read is safe because we already
      // verified `name` is an own property of the trusted math object.
      return observePromise(math[name]);
    };
  }

  // Valueless unit symbols (`km`, `s`, …) are not own properties of the math
  // namespace. Resolve them through the trusted Unit constructor when the
  // name is a real unit. A same-named function already on `math` (for
  // example `min`) keeps the branch above, except as an operand (compileUnitOperand).
  // User scope still wins.
  const unitCtor = math.Unit as
    | {
        isValuelessUnit?: (unitName: string) => boolean;
        new (value: null, unitName: string): unknown;
      }
    | undefined;
  if (
    typeof unitCtor === 'function' &&
    typeof unitCtor.isValuelessUnit === 'function' &&
    unitCtor.isValuelessUnit(name)
  ) {
    if (nameIsSafe) {
      return function evalUnitSymbol(scope: Scope) {
        if (scope === EMPTY_READONLY_SCOPE) {
          return new unitCtor(null, name);
        }
        if (scope instanceof FastPlainScope) {
          const obj = scope.wrappedObject;
          if (obj.constructor === Object) {
            if (name in obj) return observePromise(obj[name]);
            return new unitCtor(null, name);
          }
        }
        if (scope.has(name)) {
          return observePromise(scope.get(name));
        }
        return new unitCtor(null, name);
      };
    }
    return function evalUnitSymbol(scope: Scope) {
      if (scope.has(name)) {
        return observePromise(scope.get(name));
      }
      return new unitCtor(null, name);
    };
  }

  // Unknown symbol - check scope at runtime
  if (nameIsSafe) {
    return function evalSymbolNode(scope: Scope) {
      if (scope instanceof FastPlainScope) {
        const obj = scope.wrappedObject;
        if (obj.constructor === Object) {
          if (name in obj) return observePromise(obj[name]);
          throw undefinedSymbol(name);
        }
      }
      if (scope.has(name)) {
        return observePromise(scope.get(name));
      }
      throw undefinedSymbol(name);
    };
  }
  return function evalSymbolNode(scope: Scope) {
    if (scope.has(name)) {
      return observePromise(scope.get(name));
    }
    throw undefinedSymbol(name);
  };
}

function compileOperatorNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const opNode = node as MathNode & { fn: string; args: MathNode[] };
  const fnName: string = opNode.fn;

  if (typeof fnName !== 'string' || !(fnName in math)) {
    throw new Error(`Function "${fnName}" missing in provided namespace "math"`);
  }

  const fn = math[fnName] as MathFunction & { rawArgs?: boolean };

  // rawArgs (expression-language transforms, e.g. lazy `and`/`or`/`??`): the
  // function receives the UNevaluated argument nodes plus the namespace and
  // scope, so it can short-circuit without evaluating the other side.
  if (fn.rawArgs === true) {
    if (activeCompileMeta !== null) activeCompileMeta.mayCaptureScope = true;
    const rawNodes = opNode.args;
    // The operands may name parameters of an enclosing expression function (`f(a) = a and b`).
    return function evalOperatorNodeRaw(scope: Scope, args: Record<string, unknown>) {
      return observePromise(fn(rawNodes, math, rawArgsScope(scope, args)));
    };
  }

  const evalArgs: CompiledNode[] = opNode.args.map(
    (arg) =>
      compileUnitOperand(fnName, arg, math, argNames) ?? compileNode(arg, math, argNames, depth)
  );

  // Optimize for common arity
  if (evalArgs.length === 1) {
    const evalArg0 = evalArgs[0];
    return function evalOperatorNode(
      scope: Scope,
      args: Record<string, unknown>,
      context: unknown
    ) {
      return observePromise(fn(evalArg0(scope, args, context)));
    };
  }

  if (evalArgs.length === 2) {
    const evalArg0 = evalArgs[0];
    const evalArg1 = evalArgs[1];
    return function evalOperatorNode(
      scope: Scope,
      args: Record<string, unknown>,
      context: unknown
    ) {
      return observePromise(fn(evalArg0(scope, args, context), evalArg1(scope, args, context)));
    };
  }

  return function evalOperatorNode(scope: Scope, args: Record<string, unknown>, context: unknown) {
    const values = evalArgs.map((e) => e(scope, args, context));
    return observePromise(fn(...values));
  };
}

function compileFunctionNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const fnNodeOuter = node as MathNode & {
    args: MathNode[];
    fn: MathNode & {
      isSymbolNode?: boolean;
      name?: string;
      isAccessorNode?: boolean;
      object?: MathNode;
      index?: MathNode & ObjectPropertyIndex;
    };
  };
  // Get the function name from the fn property (which is a SymbolNode)
  const fnNode = fnNodeOuter.fn;
  if (fnNode && fnNode.isSymbolNode) {
    const name: string = fnNode.name as string;

    // A parameter of an enclosing expression function (`twice(func, x) = func(func(x))`)
    // shadows the scope and the namespace, as in mathjs: the innermost definition binds it.
    if (argNames[name] === true) {
      return observeCompiled(compileParameterCall(name, fnNodeOuter.args, math, argNames, depth));
    }

    // rawArgs (expression-language transforms, e.g. map/filter/forEach with
    // 1-based callback indices): statically detectable from the namespace,
    // mirroring mathjs FunctionNode._compile. The function receives the raw
    // argument NODES plus the namespace and scope.
    const hasStaticOwn = Object.prototype.hasOwnProperty.call(math, name);
    const staticFn = hasStaticOwn
      ? (math[name] as MathFunction & { rawArgs?: boolean })
      : undefined;
    if (typeof staticFn === 'function' && staticFn.rawArgs === true) {
      if (activeCompileMeta !== null) activeCompileMeta.mayCaptureScope = true;
      const rawNodes = fnNodeOuter.args;
      return function evalFunctionNodeRaw(scope: Scope, args: Record<string, unknown>) {
        // the name can be shadowed in scope by a non-rawArgs function
        const shadow = scope.has(name) ? scope.get(name) : undefined;
        if (typeof shadow === 'function') {
          // A caller's own rawArgs function in the scope gets the nodes, like any other one.
          if (isRawArgsFunction(shadow as MathFunction)) {
            return observePromise(
              (shadow as MathFunction)(rawNodes, math, rawArgsScope(scope, args))
            );
          }
          const values = rawNodes.map((rn) =>
            compileNode(rn, math, argNames, depth)(scope, args, undefined)
          );
          return observePromise((shadow as MathFunction)(...values));
        }
        return observePromise(staticFn(rawNodes, math, rawArgsScope(scope, args)));
      };
    }

    const evalArgs: CompiledNode[] = fnNodeOuter.args.map((arg) =>
      compileNode(arg, math, argNames, depth)
    );
    const rawNodes = fnNodeOuter.args;
    const nameIsSafe = isSafeProperty(SAFE_KEY_PROBE, name);

    const resolveFn = (scope: Scope): MathFunction => {
      if (scope.has(name)) {
        const value = scope.get(name);
        if (typeof value === 'function') return value as MathFunction;
        throw new TypeError(`'${name}' is not a function; its value is:\n  ${value}`);
      }
      if (hasStaticOwn) {
        const value = math[name];
        if (typeof value === 'function') return value as MathFunction;
        throw new TypeError(`'${name}' is not a function; its value is:\n  ${value}`);
      }
      throw new Error(`Undefined function "${name}"`);
    };

    // Fast path when `name` is a known non-rawArgs function on `math` and a safe plain-object key.
    if (nameIsSafe && typeof staticFn === 'function') {
      switch (evalArgs.length) {
        case 0:
          return function evalFunctionNode(
            scope: Scope,
            args: Record<string, unknown>,
            _context: unknown
          ) {
            if (scope === EMPTY_READONLY_SCOPE) return observePromise(staticFn());
            if (scope instanceof FastPlainScope) {
              const obj = scope.wrappedObject;
              if (obj.constructor === Object) {
                if (!(name in obj)) return observePromise(staticFn());
                const shadowed = obj[name];
                if (typeof shadowed !== 'function') {
                  throw new TypeError(`'${name}' is not a function; its value is:\n  ${shadowed}`);
                }
                if (isRawArgsFunction(shadowed as MathFunction)) {
                  return observePromise(
                    (shadowed as MathFunction)(rawNodes, math, rawArgsScope(scope, args))
                  );
                }
                return observePromise((shadowed as MathFunction)());
              }
            }
            const fn = resolveFn(scope);
            if (isRawArgsFunction(fn)) {
              return observePromise(fn(rawNodes, math, rawArgsScope(scope, args)));
            }
            return observePromise(fn());
          };
        case 1: {
          const evalArg0 = evalArgs[0];
          return function evalFunctionNode(
            scope: Scope,
            args: Record<string, unknown>,
            context: unknown
          ) {
            if (scope === EMPTY_READONLY_SCOPE) {
              return observePromise(staticFn(evalArg0(scope, args, context)));
            }
            if (scope instanceof FastPlainScope) {
              const obj = scope.wrappedObject;
              if (obj.constructor === Object) {
                if (!(name in obj)) {
                  return observePromise(staticFn(evalArg0(scope, args, context)));
                }
                const shadowed = obj[name];
                if (typeof shadowed !== 'function') {
                  throw new TypeError(`'${name}' is not a function; its value is:\n  ${shadowed}`);
                }
                if (isRawArgsFunction(shadowed as MathFunction)) {
                  return observePromise(
                    (shadowed as MathFunction)(rawNodes, math, rawArgsScope(scope, args))
                  );
                }
                return observePromise((shadowed as MathFunction)(evalArg0(scope, args, context)));
              }
            }
            const fn = resolveFn(scope);
            if (isRawArgsFunction(fn)) {
              return observePromise(fn(rawNodes, math, rawArgsScope(scope, args)));
            }
            return observePromise(fn(evalArg0(scope, args, context)));
          };
        }
        case 2: {
          const evalArg0 = evalArgs[0];
          const evalArg1 = evalArgs[1];
          return function evalFunctionNode(
            scope: Scope,
            args: Record<string, unknown>,
            context: unknown
          ) {
            if (scope === EMPTY_READONLY_SCOPE) {
              return observePromise(
                staticFn(evalArg0(scope, args, context), evalArg1(scope, args, context))
              );
            }
            if (scope instanceof FastPlainScope) {
              const obj = scope.wrappedObject;
              if (obj.constructor === Object) {
                if (!(name in obj)) {
                  return observePromise(
                    staticFn(evalArg0(scope, args, context), evalArg1(scope, args, context))
                  );
                }
                const shadowed = obj[name];
                if (typeof shadowed !== 'function') {
                  throw new TypeError(`'${name}' is not a function; its value is:\n  ${shadowed}`);
                }
                if (isRawArgsFunction(shadowed as MathFunction)) {
                  return observePromise(
                    (shadowed as MathFunction)(rawNodes, math, rawArgsScope(scope, args))
                  );
                }
                return observePromise(
                  (shadowed as MathFunction)(
                    evalArg0(scope, args, context),
                    evalArg1(scope, args, context)
                  )
                );
              }
            }
            const fn = resolveFn(scope);
            if (isRawArgsFunction(fn)) {
              return observePromise(fn(rawNodes, math, rawArgsScope(scope, args)));
            }
            return observePromise(
              fn(evalArg0(scope, args, context), evalArg1(scope, args, context))
            );
          };
        }
        default:
          return function evalFunctionNode(
            scope: Scope,
            args: Record<string, unknown>,
            context: unknown
          ) {
            if (scope === EMPTY_READONLY_SCOPE) {
              const values = evalArgs.map((e) => e(scope, args, context));
              return observePromise(staticFn(...values));
            }
            const fn = resolveFn(scope);
            if (isRawArgsFunction(fn)) {
              return observePromise(fn(rawNodes, math, rawArgsScope(scope, args)));
            }
            const values = evalArgs.map((e) => e(scope, args, context));
            return observePromise(fn(...values));
          };
      }
    }

    // Optimize for common arities. A function that the caller placed in the scope with
    // `rawArgs = true` receives the unevaluated argument nodes, the namespace this expression
    // was compiled against (the sandboxed one for a default evaluate) and the scope, as in
    // mathjs. Only the caller can set the flag: an expression cannot write a property of a
    // function (`setSafeProperty` accepts plain objects and arrays only).
    switch (evalArgs.length) {
      case 0:
        return function evalFunctionNode(
          scope: Scope,
          args: Record<string, unknown>,
          _context: unknown
        ) {
          const fn = resolveFn(scope);
          if (isRawArgsFunction(fn)) {
            return observePromise(fn(rawNodes, math, rawArgsScope(scope, args)));
          }
          return observePromise(fn());
        };
      case 1: {
        const evalArg0 = evalArgs[0];
        return function evalFunctionNode(
          scope: Scope,
          args: Record<string, unknown>,
          context: unknown
        ) {
          const fn = resolveFn(scope);
          if (isRawArgsFunction(fn)) {
            return observePromise(fn(rawNodes, math, rawArgsScope(scope, args)));
          }
          return observePromise(fn(evalArg0(scope, args, context)));
        };
      }
      case 2: {
        const evalArg0 = evalArgs[0];
        const evalArg1 = evalArgs[1];
        return function evalFunctionNode(
          scope: Scope,
          args: Record<string, unknown>,
          context: unknown
        ) {
          const fn = resolveFn(scope);
          if (isRawArgsFunction(fn)) {
            return observePromise(fn(rawNodes, math, rawArgsScope(scope, args)));
          }
          return observePromise(fn(evalArg0(scope, args, context), evalArg1(scope, args, context)));
        };
      }
      default:
        return function evalFunctionNode(
          scope: Scope,
          args: Record<string, unknown>,
          context: unknown
        ) {
          const fn = resolveFn(scope);
          if (isRawArgsFunction(fn)) {
            return observePromise(fn(rawNodes, math, rawArgsScope(scope, args)));
          }
          const values = evalArgs.map((e) => e(scope, args, context));
          return observePromise(fn(...values));
        };
    }
  }

  // Fallback: fn is an expression (e.g., accessor like obj.method()).
  // For AccessorNode-with-property-name we route through getSafeMethod so
  // method calls like ({}).constructor() and arr.constructor() are blocked.
  if (
    fnNode &&
    fnNode.isAccessorNode &&
    fnNode.index &&
    fnNode.index.isObjectProperty &&
    fnNode.index.isObjectProperty()
  ) {
    const evalArgs: CompiledNode[] = fnNodeOuter.args.map((arg) =>
      compileNode(arg, math, argNames, depth)
    );
    const evalObject = compileNode(fnNode.object as MathNode, math, argNames, depth);
    const methodName: string = fnNode.index.getObjectProperty!();
    return function evalFunctionNode(
      scope: Scope,
      args: Record<string, unknown>,
      context: unknown
    ) {
      const obj = evalObject(scope, args, context);
      const fn = getSafeMethod(obj, methodName);
      if (typeof fn !== 'function') {
        throw new TypeError('Expression does not evaluate to a function');
      }
      const values = evalArgs.map((e) => e(scope, args, context));
      return observePromise(fn.apply(obj, values));
    };
  }

  // General fallback (computed accessor, etc.)
  const evalArgs: CompiledNode[] = fnNodeOuter.args.map((arg) =>
    compileNode(arg, math, argNames, depth)
  );
  const evalFn = compileNode(fnNode, math, argNames, depth);
  return function evalFunctionNode(scope: Scope, args: Record<string, unknown>, context: unknown) {
    const fn = evalFn(scope, args, context);
    if (typeof fn !== 'function') {
      throw new TypeError('Expression does not evaluate to a function');
    }
    const values = evalArgs.map((e) => e(scope, args, context));
    return observePromise((fn as MathFunction)(...values));
  };
}

/**
 * Call the function that a parameter of an enclosing expression function holds. The value is
 * whatever the caller of that function passed, so the call goes through the sandbox check of
 * `assertParameterCallable` (a host function, a class constructor or a denylisted function is
 * refused). A `rawArgs` function gets the argument nodes, the namespace and the scope with the
 * parameters, like a scope function with the flag.
 */
function compileParameterCall(
  name: string,
  argNodes: MathNode[],
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const evalArgs: CompiledNode[] = argNodes.map((arg) => compileNode(arg, math, argNames, depth));
  return function evalParameterCall(scope: Scope, args: Record<string, unknown>, context: unknown) {
    // `argNames` marks `name` as a parameter, so `args` (a prototype chain of plain objects that
    // the function assignment compiler builds) holds it.
    const fn = args[name];
    if (typeof fn !== 'function') {
      throw new TypeError(`Argument '${name}' was not a function; received: ${String(fn)}`);
    }
    assertParameterCallable(name, fn as MathFunction, math);
    if (isRawArgsFunction(fn as MathFunction)) {
      return (fn as MathFunction)(argNodes, math, rawArgsScope(scope, args));
    }
    const values = evalArgs.map((e) => e(scope, args, context));
    return (fn as MathFunction)(...values);
  };
}

/**
 * Compile a matrix literal. With the host's matrix-literal setting on, the literal is a matrix;
 * a literal nested directly in another (`[[1, 2], [3, 4]]`) evaluates to its plain rows and only
 * the outermost one builds the matrix. The matrix constructor reads nested Arrays and nested
 * matrices alike, so the result is the same as building a matrix per row, without the copies.
 */
function compileArrayNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number,
  nested = false
): CompiledNode {
  const items = (node as MathNode & { items: MathNode[] }).items;
  const evalItems: CompiledNode[] = items.map((item) =>
    (item as MathNode & NodeFlags).isArrayNode === true && depth < MAX_COMPILE_DEPTH
      ? compileArrayNode(item, math, argNames, depth + 1, true)
      : compileNode(item, math, argNames, depth)
  );
  const matrix = !nested && matrixLiterals(math) ? (math.matrix as MathFunction) : undefined;
  return function evalArrayNode(scope: Scope, args: Record<string, unknown>, context: unknown) {
    const values = evalItems.map((e) => e(scope, args, context));
    return matrix ? matrix(values) : values;
  };
}

function compileAssignmentNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const asgNode = node as MathNode & {
    value: MathNode;
    name?: string;
    object: MathNode & {
      isSymbolNode?: boolean;
      isAccessorNode?: boolean;
      name?: string;
      object?: MathNode;
      index?: MathNode & ObjectPropertyIndex;
    };
    index: (MathNode & ObjectPropertyIndex) | null;
  };

  const evalValue = compileNode(asgNode.value, math, argNames, depth);

  if (asgNode.object?.isSymbolNode && !asgNode.index) {
    const name = asgNode.object.name as string;
    return function evalAssignmentNode(
      scope: Scope,
      args: Record<string, unknown>,
      context: unknown
    ) {
      const value = evalValue(scope, args, context);
      scope.set(name, value);
      return value;
    };
  }

  if (asgNode.object?.isAccessorNode && !asgNode.index) {
    const evalObject = compileNode(asgNode.object.object as MathNode, math, argNames, depth);
    if (asgNode.object.index?.isObjectProperty?.()) {
      const prop = asgNode.object.index.getObjectProperty?.() ?? '';
      return function evalAssignmentNode(
        scope: Scope,
        args: Record<string, unknown>,
        context: unknown
      ) {
        const obj = evalObject(scope, args, context);
        const value = evalValue(scope, args, context);
        return setSafeProperty(obj, prop, value);
      };
    }
  }

  const fallbackName = asgNode.name ?? asgNode.object?.name;
  if (fallbackName && !asgNode.index) {
    return function evalAssignmentNode(
      scope: Scope,
      args: Record<string, unknown>,
      context: unknown
    ) {
      const value = evalValue(scope, args, context);
      scope.set(fallbackName, value);
      return value;
    };
  }

  if (!asgNode.index) {
    throw new Error('Unsupported assignment target');
  }

  const subsetFn = math.subset as ((...args: unknown[]) => unknown) | undefined;
  if (typeof subsetFn !== 'function') {
    throw new Error('subset is not in the math scope');
  }
  const matrixCtor = math.matrix as ((data: unknown[]) => unknown) | undefined;
  const assign = assignFactory({
    subset: subsetFn,
    matrix: matrixCtor as
      | ((data: unknown[]) => { subset(index: unknown, value: unknown): { valueOf(): unknown[] } })
      | undefined,
  });
  const access = accessFactory({ subset: subsetFn });

  const evalObject = compileNode(asgNode.object, math, argNames, depth);
  const evalIndex = asgNode.index ? compileNode(asgNode.index, math, argNames, depth) : null;
  const symbolName = (asgNode.object as { name?: string }).name;

  if (asgNode.index?.isObjectProperty?.()) {
    const prop = asgNode.index.getObjectProperty?.() ?? '';
    return function evalAssignmentNode(
      scope: Scope,
      args: Record<string, unknown>,
      context: unknown
    ) {
      const object = evalObject(scope, args, context);
      const value = evalValue(scope, args, context);
      setSafeProperty(object, prop, value);
      return value;
    };
  }

  if (asgNode.object.isSymbolNode) {
    const name = symbolName as string;
    return function evalAssignmentNode(
      scope: Scope,
      args: Record<string, unknown>,
      context: unknown
    ) {
      const childObject = evalObject(scope, args, context);
      const value = evalValue(scope, args, context);
      const index = evalIndex!(scope, args, childObject);
      scope.set(name, assign(childObject, index as Parameters<typeof assign>[1], value));
      return value;
    };
  }

  if (!asgNode.object.isAccessorNode || !asgNode.object.object || !asgNode.object.index) {
    throw new Error('Unsupported assignment target');
  }

  const accessorObject = asgNode.object;
  const parentObject = accessorObject.object as MathNode;
  const parentIndexNode = accessorObject.index as MathNode & ObjectPropertyIndex;
  const evalParentObject = compileNode(parentObject, math, argNames, depth);

  if (parentIndexNode.isObjectProperty && parentIndexNode.isObjectProperty()) {
    const parentProp = parentIndexNode.getObjectProperty?.() ?? '';
    return function evalAssignmentNode(
      scope: Scope,
      args: Record<string, unknown>,
      context: unknown
    ) {
      const parent = evalParentObject(scope, args, context);
      const childObject = getSafeProperty(parent, parentProp);
      const index = evalIndex!(scope, args, childObject);
      const value = evalValue(scope, args, context);
      setSafeProperty(
        parent,
        parentProp,
        assign(childObject, index as Parameters<typeof assign>[1], value)
      );
      return value;
    };
  }

  const evalParentIndex = compileNode(parentIndexNode, math, argNames, depth);
  return function evalAssignmentNode(
    scope: Scope,
    args: Record<string, unknown>,
    context: unknown
  ) {
    const parent = evalParentObject(scope, args, context);
    const parentIndex = evalParentIndex(scope, args, parent);
    const childObject = access(parent, parentIndex as Parameters<typeof access>[1]);
    const index = evalIndex!(scope, args, childObject);
    const value = evalValue(scope, args, context);
    assign(
      parent,
      parentIndex as Parameters<typeof assign>[1],
      assign(childObject, index as Parameters<typeof assign>[1], value)
    );
    return value;
  };
}

function compileBlockNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const blocks = (node as MathNode & { blocks: Array<{ node: MathNode; visible: boolean }> })
    .blocks;
  const evalBlocks = blocks.map((block) => ({
    evaluate: compileNode(block.node, math, argNames, depth),
    visible: block.visible,
  }));
  const useBlockResultSet = math.compatBlockResultSet === true;
  const ResultSetClass = math.ResultSet as (new (entries: unknown[]) => unknown) | undefined;

  return function evalBlockNode(scope: Scope, args: Record<string, unknown>, context: unknown) {
    const results: unknown[] = [];
    for (const block of evalBlocks) {
      const result = block.evaluate(scope, args, context);
      if (block.visible) {
        results.push(result);
      }
    }
    if (useBlockResultSet && typeof ResultSetClass === 'function') {
      return new ResultSetClass(results);
    }
    if (results.length === 1) return results[0];
    if (results.length > 1) return results;
    return undefined;
  };
}

function compileConditionalNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const condNode = node as MathNode & {
    condition: MathNode;
    trueExpr: MathNode;
    falseExpr: MathNode;
  };
  const evalCondition = compileNode(condNode.condition, math, argNames, depth);
  const evalTrueExpr = compileNode(condNode.trueExpr, math, argNames, depth);
  const evalFalseExpr = compileNode(condNode.falseExpr, math, argNames, depth);

  return function evalConditionalNode(
    scope: Scope,
    args: Record<string, unknown>,
    context: unknown
  ) {
    const condition = evalCondition(scope, args, context);
    return testCondition(condition)
      ? evalTrueExpr(scope, args, context)
      : evalFalseExpr(scope, args, context);
  };
}

function compileObjectNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const properties = (node as MathNode & { properties: Record<string, MathNode> }).properties;
  const keys = Object.keys(properties);
  const evalProps: Array<{ key: string; evaluate: CompiledNode }> = keys.map((key) => ({
    key,
    evaluate: compileNode(properties[key], math, argNames, depth),
  }));

  return function evalObjectNode(scope: Scope, args: Record<string, unknown>, context: unknown) {
    const result: Record<string, unknown> = {};
    for (const prop of evalProps) {
      // Sandbox: skip reserved keys (`constructor`, `__proto__`, …) instead of
      // failing the whole literal; safe keys still use setSafeProperty.
      if (!isSafeProperty(result, prop.key)) continue;
      setSafeProperty(result, prop.key, prop.evaluate(scope, args, context));
    }
    return result;
  };
}

function compileRangeNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const rangeFn = math.range as MathFunction | undefined;
  if (!rangeFn) {
    throw new Error('Function "range" missing in math namespace (required for range expressions)');
  }

  const rngNode = node as MathNode & { start: MathNode; end: MathNode; step?: MathNode };
  const evalStart = compileNode(rngNode.start, math, argNames, depth);
  const evalEnd = compileNode(rngNode.end, math, argNames, depth);

  if (rngNode.step) {
    const evalStep = compileNode(rngNode.step, math, argNames, depth);
    return function evalRangeNode(scope: Scope, args: Record<string, unknown>, context: unknown) {
      return rangeFn(
        evalStart(scope, args, context),
        evalEnd(scope, args, context),
        evalStep(scope, args, context)
      );
    };
  }

  return function evalRangeNode(scope: Scope, args: Record<string, unknown>, context: unknown) {
    return rangeFn(evalStart(scope, args, context), evalEnd(scope, args, context));
  };
}

function compileRelationalNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const relNode = node as MathNode & { params: MathNode[]; conditionals: string[] };
  const compiled: CompiledNode[] = relNode.params.map((p) => compileNode(p, math, argNames, depth));
  const conditionals: string[] = relNode.conditionals;

  return function evalRelationalNode(
    scope: Scope,
    args: Record<string, unknown>,
    context: unknown
  ): boolean {
    let evalLhs: unknown;
    let evalRhs = compiled[0](scope, args, context);

    for (let i = 0; i < conditionals.length; i++) {
      evalLhs = evalRhs;
      evalRhs = compiled[i + 1](scope, args, context);
      const condFn = math[conditionals[i]] as MathFunction | undefined;
      if (!condFn) {
        throw new Error(`Unknown comparison function: "${conditionals[i]}"`);
      }
      if (!condFn(evalLhs, evalRhs)) {
        return false;
      }
    }
    return true;
  };
}

function compileFunctionAssignmentNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const faNode = node as MathNode & { params: string[]; expr: MathNode; name: string };
  const childArgNames: Record<string, boolean> = Object.create(argNames);
  for (const param of faNode.params) {
    childArgNames[param] = true;
  }

  const evalExpr = withStackFrame(compileNode(faNode.expr, math, childArgNames, depth));
  const bodyText = String(faNode.expr);
  const name: string = faNode.name;
  const params: string[] = faNode.params;

  return function evalFunctionAssignmentNode(
    scope: Scope,
    args: Record<string, unknown>,
    _context: unknown
  ) {
    const fn = function (...fnArgs: unknown[]) {
      const childArgs: Record<string, unknown> = Object.create(args);
      for (let i = 0; i < params.length; i++) {
        childArgs[params[i]] = fnArgs[i];
      }
      return evalExpr(scope, childArgs, undefined);
    };
    Object.assign(fn, { syntax: name + '(' + params.join(', ') + ')' });
    // The body text, as mathjs keeps it: `Parser#toJSON` serializes a function as
    // `syntax = expr`, and `Parser.fromJSON` defines it again from that text.
    Object.assign(fn, { expr: bodyText });
    // The declared name is the function's `.name` (#1580); the closure variable
    // would otherwise infer the name `fn`.
    Object.defineProperty(fn, 'name', { value: name, configurable: true });
    rememberDefinition(fn, { params, body: faNode.expr });
    scope.set(name, fn);
    return fn;
  };
}

function compileAccessorNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const accNode = node as MathNode & {
    object: MathNode;
    optionalChaining?: boolean;
    index: MathNode & ObjectPropertyIndex;
  };
  const evalObject = compileNode(accNode.object, math, argNames, depth);

  if (accNode.index && accNode.index.isObjectProperty && accNode.index.isObjectProperty()) {
    const prop = accNode.index.getObjectProperty!();
    return function evalAccessorNode(
      scope: Scope,
      args: Record<string, unknown>,
      context: unknown
    ) {
      const object = evalObject(scope, args, context);
      if (accNode.optionalChaining && object == null) return undefined;
      // Sandbox: only whitelisted/own properties readable; constructor /
      // __proto__ / call / apply etc. are rejected.
      return getSafeProperty(object, prop);
    };
  }

  // Array/matrix indexing
  const evalIndex = compileNode(accNode.index, math, argNames, depth);
  return function evalAccessorNode(scope: Scope, args: Record<string, unknown>, context: unknown) {
    const object = evalObject(scope, args, context);
    if (accNode.optionalChaining && object == null) return undefined;
    // The indexed OBJECT is the context for the index evaluation — the
    // IndexNode's `end` symbol resolves against its size (mathjs parity).
    const index = evalIndex(scope, args, object);
    // Strings are primitive indexing, not host objects. Everything else must
    // be a math value or a plain collection before a numeric index or subset.
    const nativeMatrixSubset =
      typeof math.subset === 'function' &&
      object !== null &&
      typeof object === 'object' &&
      (object as Record<symbol, unknown>)[NATIVE_MATRIX_BRAND] === true;
    if (typeof object !== 'string' && !nativeMatrixSubset) assertSandboxReceiver(object);
    // Use math.subset if available for matrix indexing
    if (math.subset) {
      return (math.subset as MathFunction)(object, index);
    }
    // Numeric (typed) array index is safe; for arbitrary keys defer to
    // getSafeProperty to keep the sandbox closed.
    if (typeof index === 'number') {
      return (object as Record<number, unknown>)[index];
    }
    return getSafeProperty(object, index);
  };
}

function compileIndexNode(
  node: MathNode,
  math: Record<string, unknown>,
  argNames: Record<string, boolean>,
  depth: number
): CompiledNode {
  const dimensionNodes = (node as MathNode & { dimensions: MathNode[] }).dimensions;
  // `end` support (mathjs parity): inside dimension i of `A[...]`, the symbol
  // `end` resolves to the size of A along that dimension (1-based last index).
  // Compile each dimension with `end` registered as an argument name; at eval
  // time, supply args.end from the context's size when the dimension uses it.
  const usesEnd = dimensionNodes.map(
    (dim) =>
      (dim as MathNode & { filter?: (cb: (n: unknown) => boolean) => unknown[] }).filter?.(
        (n) =>
          (n as { isSymbolNode?: boolean; name?: string }).isSymbolNode === true &&
          (n as { name?: string }).name === 'end'
      )?.length ?? 0
  );
  const evalDimensions: CompiledNode[] = dimensionNodes.map((dim, i) => {
    if (usesEnd[i]) {
      const childArgNames: Record<string, boolean> = Object.create(argNames);
      childArgNames.end = true;
      return compileNode(dim, math, childArgNames, depth);
    }
    return compileNode(dim, math, argNames, depth);
  });
  const originOf = worksheetIndexOrigin(math);

  return function evalIndexNode(scope: Scope, args: Record<string, unknown>, context: unknown) {
    const shift = originOf === undefined ? 0 : originOf(scope) - 1;
    let dimensions = evalDimensions.map((e, i) => {
      if (usesEnd[i]) {
        const sizeFn = math.size as ((x: unknown) => unknown) | undefined;
        if (!sizeFn || context === undefined || context === null) {
          throw new Error('Cannot resolve "end": no indexing context');
        }
        const s = sizeFn(context) as { valueOf(): unknown };
        const sizes = (Array.isArray(s) ? s : (s.valueOf() as number[])) as number[];
        const childArgs: Record<string, unknown> = Object.create(args);
        childArgs.end = (sizes[i] as number) + shift;
        return e(scope, childArgs, context);
      }
      return e(scope, args, context);
    });
    if (shift !== 0) dimensions = dimensions.map((dim) => shiftIndex(dim, -shift, math));
    // Use math.index if available
    if (math.index) {
      return (math.index as MathFunction)(...dimensions);
    }
    // For single dimension, return the value directly
    if (dimensions.length === 1) return dimensions[0];
    return dimensions;
  };
}

// ---- Utilities ----

/** True for a function that asks for its argument nodes unevaluated (`fn.rawArgs = true`). */
function isRawArgsFunction(fn: MathFunction): boolean {
  return (fn as MathFunction & { rawArgs?: unknown }).rawArgs === true;
}

/**
 * The scope a `rawArgs` function receives: the evaluation scope, plus the parameters of the
 * enclosing expression function (`g(x) = raw(x + 1)`), so the raw nodes can be evaluated
 * where they stand (mathjs `createSubScope`).
 */
function rawArgsScope(scope: Scope, args: Record<string, unknown>): Scope {
  if (scope instanceof FastPlainScope) scope.escaped = true;
  const params = new Map<string, unknown>();
  // Parameters are stored on a prototype chain of plain objects (see the function
  // assignment compiler); `for...in` lists them and no Object.prototype member.
  for (const key in args) params.set(key, args[key]);
  if (params.size === 0) return scope;
  // A `Map` view (as mathjs passes), so `node.evaluate(scope)` accepts it.
  return new PartitionedMap(scopeMap(scope), params, new Set(params.keys()));
}
