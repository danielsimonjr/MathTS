import type {
  MathNode as NativeMathNode,
  CompiledExpression,
  createParse,
} from '@danielsimonjr/mathts-expression';
import type { BigNumber } from './bignumber.js';
import type { mathjsFractionClass as Fraction } from './mathjs-fraction-class.js';
import type { parse } from '@danielsimonjr/mathts-functions';

/** The four map operations MathJS recognizes on an expression scope. */
export interface MapLike<TKey = string, TValue = unknown> {
  get(key: TKey): TValue;
  set(key: TKey, value: TValue): MapLike<TKey, TValue>;
  has(key: TKey): boolean;
  keys(): IterableIterator<TKey> | TKey[];
}

/** Bindings available to an expression during evaluation. */
export type MathScope<TValue = unknown> = Record<string, TValue> | MapLike<string, TValue>;

/** A compiled expression ready to evaluate against a scope. */
export type EvalFunction = CompiledExpression;

/** A parsed compatibility node evaluates both plain objects and map-like scopes. */
export interface MathNode extends NativeMathNode {
  evaluate(scope?: MathScope): unknown;
  compile(): EvalFunction;
}

export type ConstantValue =
  string | number | boolean | null | undefined | bigint | BigNumber | Fraction;

/** A constant leaf retains its value type when cloned. */
export interface CompatConstantNode<T extends ConstantValue = number> extends MathNode {
  type: 'ConstantNode';
  isConstantNode: true;
  value: T;
  toJSON(): { mathjs: 'ConstantNode'; value: T };
  clone(): CompatConstantNode<T>;
  cloneDeep(): CompatConstantNode<T>;
}

/** A variable name in an expression. */
export interface CompatSymbolNode extends MathNode {
  type: 'SymbolNode';
  isSymbolNode: true;
  name: string;
  toJSON(): { mathjs: 'SymbolNode'; name: string };
  clone(): CompatSymbolNode;
  cloneDeep(): CompatSymbolNode;
}

export type LeafConstructors = {
  ConstantNode: new <T extends ConstantValue>(value: T) => CompatConstantNode<T>;
  SymbolNode: new (name: string) => CompatSymbolNode;
};

type ParseOptions = Parameters<ReturnType<typeof createParse>>[1];

/** Retain the native parser options and typed-function properties for strings and lists. */
export type CompatParse = {
  (expression: string, options?: ParseOptions): MathNode;
  (expression: string[], options?: ParseOptions): MathNode[];
  (expression: string | string[], options?: ParseOptions): MathNode | MathNode[];
} & typeof parse;
