/**
 * Evaluation of the worksheet nodes: programs with local variables, loops, `try ... on error`,
 * ranges, element definitions, prime notation and symbolic evaluation.
 *
 * A program runs in a scope of its own, so its assignments stay local, as in Mathcad. `break`,
 * `continue` and `return` unwind with a {@link Jump}.
 *
 * @packageDocumentation
 */

import { isMatrix } from '../guards/is.js';
import {
  directiveArguments,
  isWorksheetNode,
  type WorksheetNodeShape,
} from '../node/worksheet-node-shape.js';
import type { MathNode } from '../node/Node.js';
import { countedLoop, IterationLimitError } from '../worksheet/iteration-limit.js';
import { RangeVariable } from '../worksheet/range-variable.js';
import { worksheetHooks } from '../worksheet/hooks.js';
import { inlineDefinitions } from '../worksheet/inline-definitions.js';
import { LocalScope, type CompiledNode, type Scope } from './scope-types.js';
import { testCondition } from './test-condition.js';

/** The host setting for the kind of a matrix literal. A symbol, so no expression names it. */
export const MATRIX_LITERALS: unique symbol = /* @__PURE__ */ Symbol.for(
  'mathts.expression.matrixLiterals'
);

type MathFunction = (...args: unknown[]) => unknown;
type ArgNames = Record<string, boolean>;
type CompileChild = (child: MathNode, argNames: ArgNames) => CompiledNode;

/** Control flow that leaves a statement: thrown, and caught by the loop or program it is for. */
class Jump extends Error {
  constructor(
    readonly kind: 'break' | 'continue' | 'return',
    readonly value?: unknown
  ) {
    super(`${kind} outside a ${kind === 'return' ? 'program' : 'loop'}`);
    this.name = 'Jump';
  }
}

/** The names that the statements of a program assign, not those of a program inside it. */
export function assignedNames(node: MathNode, into: Set<string>): Set<string> {
  node.forEach((child) => {
    const n = child as MathNode & {
      isAssignmentNode?: boolean;
      isFunctionAssignmentNode?: boolean;
      object?: { name?: unknown };
      index?: unknown;
      name?: unknown;
    };
    if (isWorksheetNode(child)) {
      if (child.kind === 'program') return;
      if ((child.kind === 'for' || child.kind === 'element') && child.name !== undefined) {
        into.add(child.name);
      }
    } else if (n.isAssignmentNode === true && !n.index && typeof n.object?.name === 'string') {
      into.add(n.object.name);
    } else if (n.isFunctionAssignmentNode === true) {
      if (typeof n.name === 'string') into.add(n.name);
      return;
    }
    assignedNames(child, into);
  });
  return into;
}

/** The values that `for` and a sum run over: a range, a list, a matrix or one value. */
export function iterationValues(values: unknown): readonly unknown[] {
  if (values instanceof RangeVariable) return values.values();
  const list: unknown = isMatrix(values) ? values.valueOf() : values;
  if (Array.isArray(list)) return list.flat(Infinity);
  if (typeof values === 'string' || values === null || values === undefined) {
    throw new TypeError(`a loop needs a range or a list of values, not ${String(values)}`);
  }
  return [values];
}

/** A deep copy of nested lists; the other values are shared. */
function copyLists(value: unknown): unknown {
  return Array.isArray(value) ? value.map(copyLists) : value;
}

/**
 * The array `current` with `value` at `index`. An array that does not exist yet starts empty, a
 * new element enlarges it, and the gaps are 0. The result is a matrix when `current` is one, or
 * when it is new and the literals of the namespace are matrices.
 */
export function withElement(
  math: Record<string, unknown>,
  current: unknown,
  index: unknown,
  value: unknown
): unknown {
  if (value instanceof RangeVariable) {
    throw new TypeError('an element of an array cannot be a range variable');
  }
  const subset = math.subset as MathFunction | undefined;
  if (typeof subset !== 'function') throw new Error('subset is not in the math scope');
  const list: unknown = isMatrix(current) ? current.valueOf() : current;
  if (current !== undefined && !Array.isArray(list)) {
    throw new TypeError('only an array has elements to define');
  }
  const changed = subset(copyLists(list ?? []), index, value, 0);
  const asMatrix = isMatrix(current) || (current === undefined && matrixLiterals(math));
  return asMatrix ? (math.matrix as MathFunction)(changed) : changed;
}

/** True when `[...]` gives a matrix in this namespace (see `compileArrayNode`). */
export function matrixLiterals(math: Record<string, unknown>): boolean {
  const setting = (math as Record<symbol, (() => boolean) | undefined>)[MATRIX_LITERALS];
  return setting?.() === true;
}

/** The function a name stands for: a parameter, a definition or a function of the namespace. */
function lookUp(
  name: string,
  math: Record<string, unknown>,
  scope: Scope,
  args: Record<string, unknown>,
  isParameter: boolean
): unknown {
  if (isParameter) return args[name];
  if (scope.has(name)) return scope.get(name);
  if (Object.hasOwn(math, name)) return math[name];
  throw new Error(`Undefined symbol "${name}"`);
}

/** `f'(x)`: a numeric derivative of a function, or the transpose of a matrix times a value. */
function compilePrime(
  node: WorksheetNodeShape,
  math: Record<string, unknown>,
  argNames: ArgNames,
  evalArg: CompiledNode
): CompiledNode {
  const name = node.name as string;
  const order = node.order as number;
  const isParameter = argNames[name] === true;
  return (scope, args, context) => {
    const target = lookUp(name, math, scope, args, isParameter);
    const at = evalArg(scope, args, context);
    if (typeof target === 'function') {
      return worksheetHooks(math).differentiate(target as MathFunction, at, order, scope);
    }
    const { ctranspose, multiply } = math;
    if (typeof ctranspose !== 'function' || typeof multiply !== 'function') {
      throw new Error("the transpose A' needs ctranspose and multiply in the math scope");
    }
    let product = target;
    for (let i = 0; i < order; i++) product = ctranspose(product);
    return multiply(product, at);
  };
}

/** `e → expand → solve(x)`: hand the text, with the definitions filled in, to the host. */
function compileSymbolic(
  node: WorksheetNodeShape & MathNode,
  math: Record<string, unknown>
): CompiledNode {
  const directives = directiveArguments(node);
  const expression = node.args[0] as MathNode;
  return (scope, args) => {
    // The variable that a directive works on stays a symbol, even when it has a value.
    const keep = new Set<string>();
    for (const { args: values } of directives) {
      for (const value of values) {
        const { name, object } = value as { name?: unknown; object?: { name?: unknown } };
        const variable = object?.name ?? name;
        if (typeof variable === 'string') keep.add(variable);
      }
    }
    const text = (child: MathNode): string => inlineDefinitions(child, scope, args, keep);
    return worksheetHooks(math).symbolic(
      text(expression),
      directives.map(({ name, args: values }) => ({ name, args: values.map(text) }))
    );
  };
}

/** Run the statements of a block; the value is that of the last one. */
function sequence(statements: readonly CompiledNode[]): CompiledNode {
  return (scope, args, context) => {
    let value: unknown;
    for (const statement of statements) value = statement(scope, args, context);
    return value;
  };
}

/** Run a loop body; false when it asked to leave the loop. */
function runBody(body: () => unknown, into: { value: unknown }): boolean {
  try {
    into.value = body();
    return true;
  } catch (error) {
    if (error instanceof Jump && error.kind !== 'return') return error.kind === 'continue';
    throw error;
  }
}

/**
 * Compile one worksheet node.
 *
 * @param node - The node
 * @param math - The math namespace
 * @param argNames - The parameters of the enclosing functions
 * @param compileChild - How the caller compiles a child node (the tree compiler or `_compile`)
 */
export function compileWorksheetNode(
  node: WorksheetNodeShape & MathNode,
  math: Record<string, unknown>,
  argNames: ArgNames,
  compileChild: CompileChild
): CompiledNode {
  const { kind, args: children } = node;
  const compileAll = (names: ArgNames): CompiledNode[] =>
    children.map((child) => compileChild(child, names));

  switch (kind) {
    case 'program': {
      // An assignment to a parameter gives the program its own copy of that name.
      const assigned = [...assignedNames(node, new Set())];
      const parameters = assigned.filter((name) => argNames[name] === true);
      const names = Object.create(argNames) as ArgNames;
      for (const name of assigned) names[name] = false;
      const run = sequence(compileAll(names));
      return (scope, args, context) => {
        const local = new LocalScope(scope);
        for (const name of parameters) local.set(name, args[name]);
        try {
          return run(local, args, context);
        } catch (error) {
          if (error instanceof Jump && error.kind === 'return') return error.value;
          throw error;
        }
      };
    }
    case 'block':
      return sequence(compileAll(argNames));
    case 'if': {
      const [condition, yes, no] = compileAll(argNames) as [
        CompiledNode,
        CompiledNode,
        CompiledNode | undefined,
      ];
      return (scope, args, context) =>
        testCondition(condition(scope, args, context))
          ? yes(scope, args, context)
          : no?.(scope, args, context);
    }
    case 'for': {
      const [values, body] = compileAll(argNames) as [CompiledNode, CompiledNode];
      const name = node.name as string;
      return (scope, args, context) => {
        const items = iterationValues(values(scope, args, context));
        const result = { value: undefined as unknown };
        return countedLoop((step) => {
          for (const item of items) {
            step();
            scope.set(name, item);
            if (!runBody(() => body(scope, args, context), result)) break;
          }
          return result.value;
        });
      };
    }
    case 'while': {
      const [condition, body] = compileAll(argNames) as [CompiledNode, CompiledNode];
      return (scope, args, context) => {
        const result = { value: undefined as unknown };
        return countedLoop((step) => {
          while (testCondition(condition(scope, args, context))) {
            step();
            if (!runBody(() => body(scope, args, context), result)) break;
          }
          return result.value;
        });
      };
    }
    case 'break':
    case 'continue':
      return () => {
        throw new Jump(kind);
      };
    case 'return': {
      const [value] = compileAll(argNames);
      return (scope, args, context) => {
        throw new Jump('return', value?.(scope, args, context));
      };
    }
    case 'try': {
      const [attempt, fallback] = compileAll(argNames) as [CompiledNode, CompiledNode];
      return (scope, args, context) => {
        try {
          return attempt(scope, args, context);
        } catch (error) {
          if (error instanceof Jump || error instanceof IterationLimitError) throw error;
          return fallback(scope, args, context);
        }
      };
    }
    case 'range': {
      const parts = compileAll(argNames);
      return (scope, args, context) => {
        const values = parts.map((part) => part(scope, args, context));
        return new RangeVariable(
          values[0],
          values.at(-1),
          values.length > 2 ? values[1] : undefined,
          math
        );
      };
    }
    case 'element': {
      const [index, value] = compileAll(argNames) as [CompiledNode, CompiledNode];
      const name = node.name as string;
      return (scope, args) => {
        const current = scope.has(name) ? scope.get(name) : undefined;
        const item = value(scope, args, undefined);
        // The array is the context of its own index: `x[end + 1] := v` appends.
        const at = index(scope, args, current ?? []);
        scope.set(name, withElement(math, current, at, item));
        return item;
      };
    }
    case 'global':
      return compileChild(children[0] as MathNode, argNames);
    case 'symbolic':
      return compileSymbolic(node, math);
    case 'prime':
      return compilePrime(node, math, argNames, compileChild(children[0] as MathNode, argNames));
  }
}
