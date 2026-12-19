import type {
  MathNode as NativeMathNode,
  CompiledExpression,
  createParse,
} from '@danielsimonjr/mathts-expression';
import type { MathCollection } from './collection-types.js';
import type { BigNumber } from '../bignumber/bignumber.js';
import type { mathjsFractionClass } from '../fraction/fraction-class.js';
import type {
  BridgeMatrix,
  clone,
  derivative,
  parse,
  parser,
  resolve,
  SimplifyOptions,
} from '@danielsimonjr/mathts-functions';

/** The four map operations MathJS recognizes on an expression scope. */
export interface MapLike<TKey = string, TValue = unknown> {
  get(key: TKey): TValue;
  set(key: TKey, value: TValue): MapLike<TKey, TValue>;
  has(key: TKey): boolean;
  keys(): IterableIterator<TKey> | TKey[];
}

/** Map wrapper around a plain key-value record, recognized by `isObjectWrappingMap`. */
export interface ObjectWrappingMap<T extends string | number | symbol = string, U = unknown> {
  wrappedObject: Record<T, U>;
}

/** Two-layer map (`a` and `b`) recognized by `isPartitionedMap`. */
export interface PartitionedMap<T = string, U = unknown> {
  a: Map<T, U>;
  b: Map<T, U>;
}

// mathjs permits unchecked reads of bindings created by expression strings.
// oxlint-disable-next-line typescript/no-explicit-any
type DynamicBinding = any;

/** Parser with dynamic single-name lookup and unchanged bulk reads. */
export interface CompatParser extends ReturnType<typeof parser> {
  get(name: string): DynamicBinding;
}

/** Supply a value type to restrict the bindings available during evaluation. */
export type MathScope<TValue = DynamicBinding> = Record<string, TValue> | MapLike<string, TValue>;

/** A compiled expression ready to evaluate against a scope. */
export type EvalFunction = CompiledExpression;

/** A parsed compatibility node evaluates both plain objects and map-like scopes. */
export interface MathNode extends NativeMathNode {
  evaluate(scope?: MathScope): unknown;
  compile(): EvalFunction;
}

/** Text or a parsed node accepted by `parse` and `evaluate`. */
export type MathExpression = string | string[] | MathNode | MathCollection | BridgeMatrix;

/**
 * Legacy alias for an expression node.
 * @deprecated Use MathNode.
 */
export type MathNodeCommon = MathNode;

type NativeSimplify = typeof import('@danielsimonjr/mathts-functions').simplify;

/** A rewrite rule accepted by the compatibility simplifier. */
export type SimplifyRule = NonNullable<NativeSimplify['rules']>[number];

/** The compatibility simplifier always exposes its replaceable rule list and returns a MathNode. */
export type CompatSimplify = {
  (expr: MathNode | string): MathNode;
  (
    expr: MathNode | string,
    rules: SimplifyRule[],
    scope?: MathScope,
    options?: SimplifyOptions
  ): MathNode;
  (expr: MathNode | string, scope: MathScope, options?: SimplifyOptions): MathNode;
  rules: SimplifyRule[];
} & NativeSimplify;

/** Compatibility expression simplifier function type, including its `rules` list. */
export type Simplify = CompatSimplify;

type Expression = MathNode | string;
/** Cloning an expression yields the node returned by its own clone method. */
export type CompatNodeClone = (<T extends MathNode>(node: T) => ReturnType<T['clone']>) &
  typeof clone;

/** The symbolic derivative is another expression node. */
export type CompatDerivative = ((
  expression: Expression,
  variable: Expression,
  options?: { simplify: boolean }
) => MathNode) &
  typeof derivative;
/** Resolving bindings preserves an individual expression or a list of expressions. */
export type CompatResolve = {
  (expressions: BridgeMatrix, scope?: MathScope): import('./collection-types.js').CollectionMatrix;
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

/** Operator algebra properties accepted by `SimplifyOptions['context']`. */
export type SimplifyContext = Partial<
  Record<
    OperatorNodeFn,
    {
      trivial: boolean;
      total: boolean;
      commutative: boolean;
      associative: boolean;
    }
  >
>;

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

/** A property or subset access on an expression. */
export interface CompatAccessorNode<T extends MathNode = MathNode> extends MathNode {
  type: 'AccessorNode';
  isAccessorNode: true;
  object: T;
  index: CompatIndexNode;
  readonly name: string;
  optionalChaining: boolean;
}

/** An assignment with its target and assigned expression. */
export interface CompatAssignmentNode<T extends MathNode = MathNode> extends MathNode {
  type: 'AssignmentNode';
  isAssignmentNode: true;
  object: CompatSymbolNode | CompatAccessorNode;
  index: CompatIndexNode | null;
  value: T;
  readonly name: string;
}

/** A sequence of expressions and their visibility flags. */
export interface CompatBlockNode<T extends MathNode = MathNode> extends MathNode {
  type: 'BlockNode';
  isBlockNode: true;
  blocks: { node: T; visible: boolean }[];
}

/** A conditional expression with its two result branches. */
export interface CompatConditionalNode<
  C extends MathNode = MathNode,
  Y extends MathNode = MathNode,
  N extends MathNode = MathNode,
> extends MathNode {
  type: 'ConditionalNode';
  isConditionalNode: boolean;
  condition: C;
  trueExpr: Y;
  falseExpr: N;
}

/** A function definition with its expression body. */
export interface CompatFunctionAssignmentNode<T extends MathNode = MathNode> extends MathNode {
  type: 'FunctionAssignmentNode';
  isFunctionAssignmentNode: true;
  name: string;
  params: string[];
  expr: T;
}

/** A function call with its callee and argument expressions. */
export interface CompatFunctionNode<
  TFn = CompatSymbolNode,
  TArgs extends MathNode[] = MathNode[],
> extends MathNode {
  type: 'FunctionNode';
  isFunctionNode: true;
  fn: TFn;
  args: [...TArgs];
}

/** A chain of comparisons between parameter expressions. */
export interface CompatRelationalNode<TParams extends MathNode[] = MathNode[]> extends MathNode {
  type: 'RelationalNode';
  isRelationalNode: true;
  conditionals: string[];
  params: [...TParams];
}

/** The dimension expressions used for indexing. */
export interface CompatIndexNode<T extends MathNode[] = MathNode[]> extends MathNode {
  type: 'IndexNode';
  isIndexNode: true;
  dimensions: [...T];
  dotNotation: boolean;
}

/** An object literal with expression-valued properties. */
export interface CompatObjectNode<
  T extends Record<string, MathNode> = Record<string, MathNode>,
> extends MathNode {
  type: 'ObjectNode';
  isObjectNode: true;
  properties: T;
}

/** Compound expressions whose constructor arguments determine their child types. */
export type CompoundNodeConstructors = {
  AccessorNode: new <T extends MathNode>(
    object: T,
    index: CompatIndexNode,
    optionalChaining?: boolean
  ) => CompatAccessorNode<T>;
  AssignmentNode: {
    new <T extends MathNode>(object: CompatSymbolNode, value: T): CompatAssignmentNode<T>;
    new <T extends MathNode>(
      object: CompatSymbolNode | CompatAccessorNode,
      index: CompatIndexNode,
      value: T
    ): CompatAssignmentNode<T>;
  };
  BlockNode: new <T extends MathNode>(
    blocks: { node: T; visible?: boolean }[]
  ) => CompatBlockNode<T>;
  ConditionalNode: new <C extends MathNode, Y extends MathNode, N extends MathNode>(
    condition: C,
    trueExpr: Y,
    falseExpr: N
  ) => CompatConditionalNode<C, Y, N>;
  FunctionAssignmentNode: new <T extends MathNode>(
    name: string,
    params: (string | { name: string; type: string })[],
    expr: T
  ) => CompatFunctionAssignmentNode<T>;
  IndexNode: new <T extends MathNode[]>(
    dimensions: [...T],
    dotNotation?: boolean
  ) => CompatIndexNode<T>;
  ObjectNode: {
    new (): CompatObjectNode;
    new <T extends Record<string, MathNode>>(properties: T): CompatObjectNode<T>;
  };
};

/** Constructors that retain the types of their expression nodes. */
export type TypedNodeConstructors = CompoundNodeConstructors & {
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
  FunctionNode: new <TFn extends MathNode | string, TArgs extends MathNode[]>(
    fn: TFn,
    args: [...TArgs]
  ) => CompatFunctionNode<TFn extends string ? CompatSymbolNode : TFn, TArgs>;
  RelationalNode: new <TParams extends MathNode[]>(
    conditionals: string[],
    params: [...TParams]
  ) => CompatRelationalNode<TParams>;
};

type ParseOptions = Parameters<ReturnType<typeof createParse>>[1];

/** Retain the native parser options and typed-function properties for expressions and lists. */
export type CompatParse = {
  (expression: string, options?: ParseOptions): MathNode;
  (expression: string[], options?: ParseOptions): MathNode[];
  (expression: string | string[], options?: ParseOptions): MathNode | MathNode[];
  (expression: MathExpression, options?: ParseOptions): MathNode;
  (expressions: MathExpression[], options?: ParseOptions): MathNode[];
} & typeof parse;

/** Compatibility expression parser function type. */
export type ParseFunction = CompatParse;

/** The detailed `rationalize` result (both runtimes; mathjs 15.3.0 declaration). */
export interface RationalizeDetails {
  expression: MathNode | string;
  variables: string[];
  coefficients: unknown[];
}

/**
 * mathjs 15.3.0 `rationalize`: a node, or the detailed record when `detailed` is
 * `true` (as second argument too: both runtimes read a boolean there as `detailed`).
 */
export interface CompatRationalize {
  (expr: MathNode | string, detailed: true): RationalizeDetails;
  (
    expr: MathNode | string,
    scope: Record<string, unknown> | undefined,
    detailed: true
  ): RationalizeDetails;
  (
    expr: MathNode | string,
    optional?: Record<string, unknown> | boolean,
    detailed?: false
  ): MathNode;
  (
    expr: MathNode | string,
    optional?: Record<string, unknown> | boolean,
    detailed?: boolean
  ): MathNode | RationalizeDetails;
}

/** mathjs 15.3.0 `splitUnit`: the unit split over the given parts. */
export type CompatSplitUnit = (
  unit: import('@danielsimonjr/mathts-core').UnitInstance,
  parts: ReadonlyArray<string | import('@danielsimonjr/mathts-core').UnitInstance>
) => import('@danielsimonjr/mathts-core').UnitInstance[];
