/**
 * Compat-only `toTex` adapters for #1577 (unit names) and #1578 (boolean spacing).
 * Native expression output is unchanged; these run only on compat instance parse.
 */

import {
  mathjsCompatRelationalParenthesisToTex,
  mathjsCompatToTexString,
} from './totex-boolean-spacing.js';
import { MATHJS_PARITY_NAMES } from './parity-names.generated.js';

const MATHJS_PARITY_NAME_SET = new Set<string>(MATHJS_PARITY_NAMES);

type ToTexOptions = Record<string, unknown>;

type MathNodeLike = {
  type?: string;
  name?: string;
  forEach: (callback: (node: MathNodeLike) => void) => void;
  _toTex: (options?: ToTexOptions) => string;
  toTex: (options?: ToTexOptions) => string;
};

type UnitLike = { isValuelessUnit: (name: string) => boolean };

function visitMathNode(node: MathNodeLike, visit: (node: MathNodeLike) => void): void {
  visit(node);
  node.forEach((child) => visitMathNode(child, visit));
}

/** mathjs suppresses unit TeX only when the name is also on the mathjs instance. */
function instanceNameBlocksUnitSymbol(name: string, math: Record<string, unknown>): boolean {
  if (typeof math[name] === 'undefined') return false;
  return MATHJS_PARITY_NAME_SET.has(name);
}

function symbolUnitToTex(name: string): string {
  if (name === 'deg') return ' ^\\circ';
  const symbol = `\\mathrm{${name}}`;
  return symbol[0] === '\\' ? symbol : ` ${symbol}`;
}

/** The nodes whose `_toTex` is patched, and the roots whose `toTex` is. A node is patched once. */
const patchedNodes = new WeakSet<object>();
const patchedRoots = new WeakSet<object>();

function defineHidden(node: MathNodeLike, key: '_toTex' | 'toTex', value: unknown): void {
  // Not enumerable: the own enumerable keys of a node stay those of the mathjs node.
  Object.defineProperty(node, key, {
    value,
    enumerable: false,
    configurable: true,
    writable: true,
  });
}

function patchSymbolNodeForMathjsToTex(
  current: MathNodeLike,
  math: Record<string, unknown>,
  Unit: UnitLike
): void {
  const symbolName = current.name as string;
  const original = current._toTex.bind(current);
  defineHidden(current, '_toTex', (options?: ToTexOptions) => {
    const isUnit =
      Unit.isValuelessUnit(symbolName) && !instanceNameBlocksUnitSymbol(symbolName, math);
    if (!isUnit) return original(options);
    return symbolUnitToTex(symbolName);
  });
}

function patchRelationalNodeForMathjsParenthesisQuirk(current: MathNodeLike): void {
  const original = current._toTex.bind(current);
  defineHidden(current, '_toTex', (options?: ToTexOptions) => {
    let tex = original(options);
    if (options?.parenthesis === 'all') tex = mathjsCompatRelationalParenthesisToTex(tex);
    return tex;
  });
}

function patchBooleanOperatorToTex(node: MathNodeLike): void {
  if (typeof node.toTex !== 'function' || patchedRoots.has(node)) return;
  patchedRoots.add(node);
  const original = node.toTex.bind(node);
  defineHidden(node, 'toTex', (options?: ToTexOptions) =>
    mathjsCompatToTexString(original(options))
  );
}

/**
 * Patch one tree in a single walk. A tree that `simplify` or `resolve` returns shares nodes
 * with its parsed input, so a node that is already patched is left as it is (#1790).
 */
function patchOneParsedTree(
  node: MathNodeLike,
  mathScope: Record<string, unknown>,
  Unit: UnitLike
): void {
  visitMathNode(node, (current) => {
    const isSymbol = current.type === 'SymbolNode' && typeof current.name === 'string';
    if ((!isSymbol && current.type !== 'RelationalNode') || patchedNodes.has(current)) return;
    patchedNodes.add(current);
    if (isSymbol) patchSymbolNodeForMathjsToTex(current, mathScope, Unit);
    else patchRelationalNodeForMathjsParenthesisQuirk(current);
  });
  patchBooleanOperatorToTex(node);
}

/** Apply mathjs `parse` toTex patches to trees from `resolve` / symbolic algebra (#1790). */
export function patchParsedTreeForMathjsCompat(
  node: MathNodeLike,
  mathScope: Record<string, unknown>,
  Unit: UnitLike
): void {
  patchOneParsedTree(node, mathScope, Unit);
}

/**
 * Wrap a scoped parse function so its nodes match mathjs 15.3.0 `toTex`.
 */
export function patchParseForMathjsToTex<T extends MathNodeLike>(
  parseFn: (expr: string, options?: ToTexOptions) => T,
  mathScope: Record<string, unknown>,
  Unit: UnitLike
): typeof parseFn {
  const wrapped = (expr: string, options?: ToTexOptions) => {
    const node = options === undefined ? parseFn(expr) : parseFn(expr, options);
    if (Array.isArray(node)) {
      for (const entry of node) patchOneParsedTree(entry, mathScope, Unit);
    } else {
      patchOneParsedTree(node, mathScope, Unit);
    }
    return node;
  };
  return Object.assign(wrapped, parseFn) as typeof parseFn;
}
