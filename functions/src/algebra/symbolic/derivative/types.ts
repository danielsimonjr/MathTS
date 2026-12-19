import { type ConfigOptions } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import type {
  MathNode,
  ConstantNode,
  SymbolNode,
  ParenthesisNode,
  FunctionNode,
  OperatorNode,
} from '../node-types.js';

// Type definitions for derivative
interface ConstantNodeConstructor {
  new (value: unknown): ConstantNode;
}

interface FunctionNodeConstructor {
  new (name: string | SymbolNode, args: MathNode[]): FunctionNode;
}

interface OperatorNodeConstructor {
  new (op: string, fn: string, args: MathNode[]): OperatorNode;
}

interface ParenthesisNodeConstructor {
  new (content: MathNode): ParenthesisNode;
}

interface SymbolNodeConstructor {
  new (name: string): SymbolNode;
}

// Minimal runtime node shapes (the published generic node types do not expose
// some runtime-only fields such as OperatorNode.fn or FunctionNode.name)
/** Constant value used for numeric comparisons and string parsing. */
export interface ConstNodeLike extends MathNode {
  value: unknown;
}
/** Expression inside a pair of parentheses. */
export interface ParenNodeLike extends MathNode {
  content: MathNode;
}
/** Symbol fields used to identify the differentiation variable. */
export interface SymNodeLike extends MathNode {
  isSymbolNode?: boolean;
  name: string;
}
/** Functions, configuration, and node constructors for the derivative factory. */
export interface DerivativeDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  parse: (expr: string) => MathNode;
  simplify: (node: MathNode) => MathNode;
  equal: (a: unknown, b: unknown) => boolean;
  isZero: (x: unknown) => boolean;
  numeric: (value: number, type: string) => unknown;
  ConstantNode: ConstantNodeConstructor;
  FunctionNode: FunctionNodeConstructor;
  OperatorNode: OperatorNodeConstructor;
  ParenthesisNode: ParenthesisNodeConstructor;
  SymbolNode: SymbolNodeConstructor;
}
