/**
 * The operators of a worksheet as functions of the math namespace: sums, products, integrals,
 * derivatives and limits over a bound variable, the vectorize operator, the polar operator and
 * the membership test.
 *
 * The operators that bind a variable take their arguments unevaluated (`rawArgs`), and evaluate
 * the expression against the same sandboxed namespace that it was compiled for.
 *
 * @packageDocumentation
 */

import { Complex, isComplex, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  isBigNumber,
  isFraction,
  isFunctionNode,
  isMatrix,
  isSymbolNode,
  isUnit,
} from '../guards/is.js';
import { compile, type CompiledExpression } from '../compiler/compile.js';
import { LocalScope, type Scope } from '../compiler/scope-types.js';
import { iterationValues, matrixLiterals } from '../compiler/worksheet-nodes.js';
import type { MathNode } from '../node/Node.js';
import { SymbolNode } from '../node/classes.js';
import { BINDING_OPERATORS, boundVariable } from './binders.js';
import { worksheetHooks, type WorksheetFunction } from './hooks.js';
import { inlineDefinitions } from './inline-definitions.js';
import { countedLoop } from './iteration-limit.js';
import { RangeVariable } from './range-variable.js';

type MathFunction = (...args: unknown[]) => unknown;
type RawFunction = (args: MathNode[], math: Record<string, unknown>, scope: Scope) => unknown;

const compiled = /* @__PURE__ */ new WeakMap<object, WeakMap<MathNode, CompiledExpression>>();

/** Compile a node against a namespace once; an operator inside a loop runs it many times. */
function compiledNode(node: MathNode, math: Record<string, unknown>): CompiledExpression {
  let nodes = compiled.get(math);
  if (nodes === undefined) compiled.set(math, (nodes = new WeakMap()));
  let result = nodes.get(node);
  if (result === undefined) nodes.set(node, (result = compile(node, math)));
  return result;
}

/** Mark a function that takes its arguments as nodes. */
function raw(fn: RawFunction): RawFunction & { rawArgs: true } {
  return Object.assign(fn, { rawArgs: true as const });
}

/** The name of the bound variable, the 2nd argument of every binding operator. */
function variableOf(operator: string, args: readonly MathNode[]): string {
  const variable = args[1];
  if (variable === undefined || !isSymbolNode(variable)) {
    throw new TypeError(`${operator}: the second argument must be a variable name`);
  }
  return variable.name;
}

function checkCount(operator: string, args: readonly MathNode[], min: number, max: number): void {
  if (args.length < min || args.length > max) {
    throw new TypeError(
      `${operator}: expected ${min === max ? min : `${min} to ${max}`} arguments, got ${args.length}`
    );
  }
}

/** The expression as a function of the bound variable, over the scope of the call. */
function functionOf(
  expression: MathNode,
  variable: string,
  math: Record<string, unknown>,
  scope: Scope
): WorksheetFunction {
  const body = compiledNode(expression, math);
  return (value) => {
    const local = new LocalScope(scope);
    local.set(variable, value);
    return body.evaluate(local);
  };
}

/** `∑` and `∏`: over `a..b` with a step of 1, a list, or the values of a range variable. */
function reduction(operator: '∑' | '∏', combine: 'add' | 'multiply', empty: number): RawFunction {
  return (args, math, scope) => {
    checkCount(operator, args, 2, 4);
    const variable = variableOf(operator, args);
    const term = functionOf(args[0] as MathNode, variable, math, scope);
    const at = (i: number): unknown => compiledNode(args[i] as MathNode, math).evaluate(scope);
    let values: readonly unknown[];
    if (args.length === 4) {
      const [from, to] = [at(2), at(3)];
      if (to === Infinity && operator === '∑') {
        if (typeof from !== 'number' || !Number.isInteger(from)) {
          throw new TypeError('∑: a series starts at an integer');
        }
        return worksheetHooks(math).sumSeries(term, from, scope);
      }
      if (typeof from === 'number' && typeof to === 'number' && to < from) values = [];
      else values = new RangeVariable(from, to, undefined, math).values();
    } else {
      values = iterationValues(at(args.length === 3 ? 2 : 1));
    }
    const join = math[combine] as MathFunction;
    return countedLoop((step) => {
      let total: unknown = empty;
      values.forEach((value, i) => {
        step();
        const next = term(value);
        total = i === 0 ? next : join(total, next);
      });
      return total;
    });
  };
}

const integral: RawFunction = (args, math, scope) => {
  if (args.length === 2) {
    throw new TypeError('∫: an integral without limits has no number; evaluate it with →');
  }
  checkCount('∫', args, 4, 5);
  const f = functionOf(args[0] as MathNode, variableOf('∫', args), math, scope);
  const [a, b, method] = args.slice(2).map((node) => compiledNode(node, math).evaluate(scope));
  if (method !== undefined && typeof method !== 'string') {
    throw new TypeError('∫: the method must be a text such as "romberg"');
  }
  return worksheetHooks(math).integrate(f, a, b, method, scope);
};

const derivative: RawFunction = (args, math, scope) => {
  checkCount('∂', args, 2, 3);
  const variable = variableOf('∂', args);
  const order = args.length > 2 ? compiledNode(args[2] as MathNode, math).evaluate(scope) : 1;
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) {
    throw new RangeError('∂: the order must be a positive integer');
  }
  if (!scope.has(variable)) {
    throw new Error(`∂: ${variable} needs a value; evaluate the derivative with → for a formula`);
  }
  const f = functionOf(args[0] as MathNode, variable, math, scope);
  return worksheetHooks(math).differentiate(f, scope.get(variable), order, scope);
};

const SIDES: ReadonlyMap<unknown, 'left' | 'right' | 'both'> = /* @__PURE__ */ new Map([
  [undefined, 'both'],
  ['both', 'both'],
  ['left', 'left'],
  ['right', 'right'],
]);

const limit: RawFunction = (args, math, scope) => {
  checkCount('lim', args, 3, 4);
  const variable = variableOf('lim', args);
  const [at, sideName] = args.slice(2).map((node) => compiledNode(node, math).evaluate(scope));
  const side = SIDES.get(sideName);
  if (side === undefined) throw new RangeError('lim: the side must be "left", "right" or "both"');
  const text = inlineDefinitions(args[0] as MathNode, scope, {}, new Set([variable]));
  return worksheetHooks(math).limit(text, variable, at, side);
};

/** Nested lists of a matrix or an array, or `undefined` for a single value. */
function listOf(value: unknown): unknown[] | undefined {
  const list: unknown = isMatrix(value) ? value.valueOf() : value;
  return Array.isArray(list) ? list : undefined;
}

/** The shape that several operands share. Lists nest to the same depth with the same lengths. */
function mapTogether(lists: readonly unknown[], fn: (items: unknown[]) => unknown): unknown {
  const nested = lists.filter((entry): entry is unknown[] => Array.isArray(entry));
  if (nested.length === 0) return fn(lists.slice());
  const { length } = nested[0] as unknown[];
  if (nested.some((entry) => entry.length !== length)) {
    throw new RangeError(
      `vectorize: the arrays must have the same shape (${nested.map((x) => x.length).join(' and ')} elements)`
    );
  }
  return Array.from({ length }, (_, i) =>
    mapTogether(
      lists.map((entry) => (Array.isArray(entry) ? entry[i] : entry)),
      fn
    )
  );
}

/**
 * Turn a function of single values into one that also takes arrays: it is applied to each element,
 * and arrays given together are walked together. A single value goes with every element.
 *
 * @param fn - A function of single values
 * @returns The function of arrays; the result is a nested array, or a single value when no
 *   argument is an array
 * @throws TypeError when `fn` is not a function
 * @throws RangeError when two arrays differ in shape
 *
 * @example
 * ```ts
 * const hypotenuse = vectorize((a: number, b: number) => Math.hypot(a, b));
 * hypotenuse([3, 5], [4, 12]); // [5, 13]
 * hypotenuse([3, 0], 4); // [5, 4]
 * ```
 */
export function vectorize<T, R>(fn: (...items: T[]) => R): (...args: unknown[]) => unknown {
  if (typeof fn !== 'function') throw new TypeError('vectorize: expected a function');
  return (...args) =>
    mapTogether(
      args.map((arg) => listOf(arg) ?? arg),
      (items) => fn(...(items as T[]))
    );
}

/** A node whose value the vectorize operator walks: a name, a literal array or an element. */
function isLeaf(node: MathNode): boolean {
  const n = node as { isSymbolNode?: boolean; isArrayNode?: boolean; isAccessorNode?: boolean };
  return n.isSymbolNode === true || n.isArrayNode === true || n.isAccessorNode === true;
}

/**
 * `vectorize(e)`, the arrow over an expression in Mathcad: evaluate `e` once per element of its
 * arrays, so every product, power and function in it works on single values.
 */
const vectorizeExpression: RawFunction = (args, math, scope) => {
  checkCount('vectorize', args, 1, 1);
  const expression = args[0] as MathNode;
  const bound = new Set<string | undefined>();
  expression.traverse((node) => bound.add(boundVariable(node)));
  const names: string[] = [];
  const operands: unknown[] = [];
  const replaced = expression.transform((node, path, parent) => {
    if (!isLeaf(node) || (path === 'fn' && parent !== null && isFunctionNode(parent))) return node;
    if (isSymbolNode(node)) {
      const { name } = node;
      if (bound.has(name) || !(scope.has(name) || Object.hasOwn(math, name))) return node;
    }
    const list = listOf(compiledNode(node, math).evaluate(scope));
    if (list === undefined) return node;
    // No name of the grammar has a space, so the item names cannot hide a variable.
    const name = `vectorize item ${names.length}`;
    names.push(name);
    operands.push(list);
    const item: object = new SymbolNode(name);
    return item as MathNode;
  });
  const body = compile(replaced, math);
  const result = countedLoop((step) =>
    mapTogether(operands, (items) => {
      step();
      const local = new LocalScope(scope);
      names.forEach((name, i) => local.set(name, items[i]));
      return body.evaluate(local);
    })
  );
  return Array.isArray(result) && matrixLiterals(math)
    ? (math.matrix as MathFunction)(result)
    : result;
};

/** `r∠φ` and `complexFromPolar(r, φ)`: the complex number of magnitude `r` at the angle `φ`, in radians. */
function polar(multiply: MathFunction): (r: unknown, phi: unknown) => unknown {
  return (r, phi) => {
    const angle = isUnit(phi) ? (phi as UnitInstance).toNumber('rad') : phi;
    if (typeof angle !== 'number' || Number.isNaN(angle)) {
      throw new TypeError('∠: the angle must be a real number or an angle');
    }
    if (typeof r === 'number') return Complex.fromPolar(r, angle);
    if (!isUnit(r)) throw new TypeError('∠: the magnitude must be a real number or a quantity');
    return multiply(r, Complex.fromPolar(1, angle));
  };
}

/** The sets of numbers, by their sign in a worksheet. */
export const NUMBER_SETS: Readonly<Record<string, string>> = /* @__PURE__ */ Object.freeze({
  ℝ: 'Reals',
  ℤ: 'Integers',
  ℚ: 'Rationals',
  ℂ: 'Complexes',
  ℕ: 'NonNegativeIntegers',
});

/**
 * Membership in one of the {@link NUMBER_SETS}. A decimal such as 0.5 is inexact, so only an
 * integer or a Fraction counts as rational, as in `isElementOf` of the functions package.
 */
function inNumberSet(x: unknown, set: string): boolean {
  if (!Object.values(NUMBER_SETS).includes(set)) throw new TypeError(`∈: unknown set "${set}"`);
  if (isComplex(x)) return set === 'Complexes' || (x.im === 0 && inNumberSet(x.re, set));
  if (typeof x !== 'number' && typeof x !== 'bigint' && !isFraction(x) && !isBigNumber(x)) {
    return false;
  }
  const value = Number(x);
  if (!Number.isFinite(value)) return false;
  if (set === 'Complexes' || set === 'Reals') return true;
  if (set === 'Rationals' && isFraction(x)) return true;
  return Number.isInteger(value) && (set !== 'NonNegativeIntegers' || value >= 0);
}

/** `x ∈ S`: is the value in the list, the range or the set of numbers? */
function elementOf(math: Record<string, unknown>): (x: unknown, set: unknown) => unknown {
  return (x, set) => {
    if (typeof set === 'string') {
      const test = math.isElementOf as MathFunction | undefined;
      return typeof test === 'function' ? test(x, set) : inNumberSet(x, set);
    }
    const list = set instanceof RangeVariable ? set.values() : listOf(set);
    if (list === undefined) {
      throw new TypeError('∈: the right side must be a list, a range or a set of numbers');
    }
    const equal = (math.deepEqual ?? math.equal) as MathFunction;
    const isListed = (entry: unknown): boolean =>
      Array.isArray(entry) && !Array.isArray(x)
        ? entry.some(isListed)
        : typeof entry === typeof x && isUnit(entry) === isUnit(x) && equal(x, entry) === true;
    return list.some(isListed);
  };
}

/** `a to b`, where `b` may also be a scaling function such as `DMS`, which then shows `a`. */
function scaled(to: MathFunction | undefined): MathFunction {
  return (value, target) => {
    if (typeof target === 'function') return (target as MathFunction)(value);
    if (to === undefined) throw new Error('Function "to" missing in the worksheet namespace');
    return to(value, target);
  };
}

/** `1:3` as a vector, or the values of a range variable as one. */
function vectorOf(math: Record<string, unknown>): MathFunction {
  return (range) => {
    const values = [...iterationValues(range)];
    return matrixLiterals(math) ? (math.matrix as MathFunction)(values) : values;
  };
}

/**
 * The operators for one namespace, by name. They replace functions of the same name.
 *
 * @param math - The namespace that the worksheet evaluates against
 */
export function worksheetOperators(math: Record<string, unknown>): Record<string, unknown> {
  const binding: Record<string, RawFunction> = {
    '∑': reduction('∑', 'add', 0),
    '∏': reduction('∏', 'multiply', 1),
    '∫': integral,
    '∂': derivative,
    lim: limit,
  };
  const operators: Record<string, unknown> = {
    vectorize: raw(vectorizeExpression),
    complexFromPolar: polar((...args) => (math.multiply as MathFunction)(...args)),
    elementOf: elementOf(math),
    rangeValues: raw((args, namespace, scope) => {
      checkCount('rangeValues', args, 1, 1);
      return vectorOf(namespace)(compiledNode(args[0] as MathNode, namespace).evaluate(scope));
    }),
    to: scaled(typeof math.to === 'function' ? (math.to as MathFunction) : undefined),
    ...NUMBER_SETS,
  };
  for (const [sign, fn] of Object.entries(binding)) {
    operators[sign] = raw(fn);
    operators[BINDING_OPERATORS[sign] as string] = operators[sign];
  }
  return operators;
}
