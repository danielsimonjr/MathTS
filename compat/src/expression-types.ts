import type {
  MathNode as NativeMathNode,
  CompiledExpression,
  createParse,
} from '@danielsimonjr/mathts-expression';
import type { BigNumber } from './bignumber.js';
import type { mathjsFractionClass } from './mathjs-fraction-class.js';
import type { derivative, parse, resolve } from '@danielsimonjr/mathts-functions';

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

/**
 * Legacy alias for an expression node.
 * @deprecated Use MathNode.
 */
export type MathNodeCommon = MathNode;

type NativeSimplify = typeof import('@danielsimonjr/mathts-functions').simplify;

/** A rewrite rule accepted by the compatibility simplifier. */
export type SimplifyRule = NonNullable<NativeSimplify['rules']>[number];

/** The compatibility simplifier always exposes its replaceable rule list. */
export type CompatSimplify = NativeSimplify & { rules: SimplifyRule[] };

type Expression = MathNode | string;
/** The symbolic derivative is another expression node. */
export type CompatDerivative = ((
  expression: Expression,
  variable: Expression,
  options?: { simplify: boolean }
) => MathNode) &
  typeof derivative;
/** Resolving bindings preserves an individual expression or a list of expressions. */
export type CompatResolve = {
  (expression: Expression, scope?: MathScope): MathNode;
  (expressions: Expression[], scope?: MathScope): MathNode[];
} & typeof resolve;

/** Values accepted by a compatibility constant node. */
export type ConstantValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | bigint
  | BigNumber
  | InstanceType<typeof mathjsFractionClass>;

/** A constant leaf retains its value type when cloned. */
export interface CompatConstantNode<T extends ConstantValue = number> extends MathNode {
  type: 'ConstantNode';
  isConstantNode: true;
  value: T;
  toJSON(): { mathjs: 'ConstantNode'; value: T };
  clone(): CompatConstantNode<T>;
  cloneDeep(): CompatConstantNode<T>;
}

/** An array expression retains its child nodes in input order. */
export interface CompatArrayNode<TItems extends MathNode[] = MathNode[]> extends MathNode {
  type: 'ArrayNode';
  isArrayNode: true;
  items: [...TItems];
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

/** Maps expression operator function names to their symbols. */
export type OperatorNodeMap = {
  xor: 'xor';
  and: 'and';
  or: 'or';
  bitOr: '|';
  bitXor: '^|';
  bitAnd: '&';
  equal: '==';
  unequal: '!=';
  smaller: '<';
  larger: '>';
  smallerEq: '<=';
  largerEq: '>=';
  leftShift: '<<';
  rightArithShift: '>>';
  rightLogShift: '>>>';
  to: 'to';
  add: '+';
  subtract: '-';
  multiply: '*';
  divide: '/';
  dotMultiply: '.*';
  dotDivide: './';
  mod: 'mod';
  unaryPlus: '+';
  unaryMinus: '-';
  bitNot: '~';
  not: 'not';
  pow: '^';
  dotPow: '.^';
  factorial: '!';
};

/** An operator symbol recognized by the compatibility expression API. */
export type OperatorNodeOp = OperatorNodeMap[keyof OperatorNodeMap];
/** A function name represented by a compatibility operator node. */
export type OperatorNodeFn = keyof OperatorNodeMap;

/** An operator preserves the ordered child types through shallow and deep cloning. */
export interface CompatOperatorNode<
  TOp extends OperatorNodeMap[TFn] = never,
  TFn extends OperatorNodeFn = never,
  TArgs extends MathNode[] = MathNode[],
> extends MathNode {
  type: 'OperatorNode';
  isOperatorNode: true;
  op: TOp;
  fn: TFn;
  args: [...TArgs];
  implicit: boolean;
  isUnary(): boolean;
  isBinary(): boolean;
  clone(): CompatOperatorNode<TOp, TFn, TArgs>;
  cloneDeep(): CompatOperatorNode<TOp, TFn, TArgs>;
}

/** The child enclosed by a pair of parentheses. */
export interface CompatParenthesisNode<TContent extends MathNode = MathNode> extends MathNode {
  type: 'ParenthesisNode';
  isParenthesisNode: true;
  content: TContent;
  clone(): CompatParenthesisNode<TContent>;
  cloneDeep(): CompatParenthesisNode<TContent>;
}

/** A range expression preserves its endpoint and optional step node types. */
export interface CompatRangeNode<
  TStart extends MathNode = MathNode,
  TEnd extends MathNode = MathNode,
  TStep extends MathNode = MathNode,
> extends MathNode {
  type: 'RangeNode';
  isRangeNode: true;
  start: TStart;
  end: TEnd;
  step: TStep | null;
  clone(): CompatRangeNode<TStart, TEnd, TStep>;
  cloneDeep(): CompatRangeNode<TStart, TEnd, TStep>;
}

/** Constructors that retain the types of their expression nodes. */
export type TypedNodeConstructors = {
  ArrayNode: new <TItems extends MathNode[]>(items: [...TItems]) => CompatArrayNode<TItems>;
  ParenthesisNode: new <TContent extends MathNode>(
    content: TContent
  ) => CompatParenthesisNode<TContent>;
  RangeNode: new <
    TStart extends MathNode,
    TEnd extends MathNode,
    TStep extends MathNode = MathNode,
  >(
    start: TStart,
    end: TEnd,
    step?: TStep
  ) => CompatRangeNode<TStart, TEnd, TStep>;
  OperatorNode: new <
    TOp extends OperatorNodeMap[TFn],
    TFn extends OperatorNodeFn,
    TArgs extends MathNode[],
  >(
    op: TOp,
    fn: TFn,
    args: [...TArgs],
    implicit?: boolean
  ) => CompatOperatorNode<TOp, TFn, TArgs>;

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
