import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import type {
  MathNode,
  SymbolNode,
  ConstantNode,
  OperatorNode,
  ParenthesisNode,
  ArrayNode,
  AccessorNode,
  IndexNode,
  ObjectNode,
  FunctionNode,
} from '../node-types.js';

// Type definitions for simplify.
// NOTE: each constructor's instance type is the specific node type (not the
// MathNode base). Rules and inputs are matched with the structural guards (`isOperatorNode`, ...),
// not `instanceof`: a node built by another parse has other node classes (#937).
interface AccessorNodeConstructor {
  new (object: MathNode, index: IndexNode): AccessorNode;
}

interface ArrayNodeConstructor {
  new (items: MathNode[]): ArrayNode;
}

interface ConstantNodeConstructor {
  new (value: unknown): ConstantNode;
}

interface FunctionNodeConstructor {
  new (name: string, args: MathNode[]): FunctionNode;
}

interface IndexNodeConstructor {
  new (dimensions: MathNode[]): IndexNode;
}

interface ObjectNodeConstructor {
  new (properties: Record<string, MathNode>): ObjectNode;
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

/** Minimal runtime shape of operator/function nodes used during rule matching */
export interface NodeLike extends MathNode {
  op?: string;
  fn?: string;
  name?: string;
  implicit?: boolean;
  args: MathNode[];
}

/** Functions and node constructors for the simplification engine. */
export interface SimplifyDependencies {
  typed: TypedFunction;
  parse: (expr: string) => MathNode;
  equal: (a: unknown, b: unknown) => boolean;
  resolve: (node: MathNode, scope?: Map<string, unknown> | null) => MathNode;
  simplifyConstant: (node: MathNode, options?: SimplifyOptions) => MathNode;
  simplifyCore: (node: MathNode, options?: SimplifyOptions) => MathNode;
  AccessorNode: AccessorNodeConstructor;
  ArrayNode: ArrayNodeConstructor;
  ConstantNode: ConstantNodeConstructor;
  FunctionNode: FunctionNodeConstructor;
  IndexNode: IndexNodeConstructor;
  ObjectNode: ObjectNodeConstructor;
  OperatorNode: OperatorNodeConstructor;
  ParenthesisNode: ParenthesisNodeConstructor;
  SymbolNode: SymbolNodeConstructor;
  replacer: (key: string, value: unknown) => unknown;
}

/** A rewrite specified as text, a rule object, or a callback. */
export type RewriteRule =
  | string
  | {
      s?: string;
      l?: string;
      r?: string;
      repeat?: boolean;
      assuming?: Record<string, Record<string, boolean>>;
      imposeContext?: Record<string, Record<string, boolean>>;
      evaluate?: unknown;
      expanded?: unknown;
      expandedNC1?: unknown;
      expandedNC2?: unknown;
    }
  | ((node: MathNode, options?: SimplifyOptions) => MathNode);

/** Options for `simplify`: exact fractions, their size cap, debug logging, and operator context. */
export type SimplifyOptions = {
  consoleDebug?: boolean;
  context?: RewriteContext;
  exactFractions?: boolean;
  fractionsLimit?: number;
};

/** Operator properties that control which rewrites apply. */
export type RewriteContext = Record<string, Record<string, boolean>>;

/** Parsed rewrite with optional variants for associative operators. */
export interface CanonicalRule {
  l: MathNode;
  r: MathNode;
  repeat?: boolean;
  assuming?: Record<string, Record<string, boolean>>;
  imposeContext?: Record<string, Record<string, boolean>>;
  evaluate?: MathNode;
  expanded?: {
    l: MathNode;
    r: MathNode;
  };
  expandedNC1?: {
    l: MathNode;
    r: MathNode;
  };
  expandedNC2?: {
    l: MathNode;
    r: MathNode;
  };
  /** True when every wildcard placeholder in `l` appears at most once (internal). */
  allDistinctPlaceholders?: boolean;
  /** Precomputed root OperatorNode op/fn for O(1) rejection in `applyRule` (internal). */
  rootOp?: string;
  rootFn?: string;
  /** Precomputed root FunctionNode name for O(1) rejection in `applyRule` (internal). */
  rootFnName?: string;
}

/** A parsed rewrite or a callback ready to apply to a node. */
export type ParsedRule = CanonicalRule | ((node: MathNode, options?: SimplifyOptions) => MathNode);

/** Nodes bound to placeholders by a successful match. */
export interface MatchResult {
  placeholders: Record<string, MathNode>;
}
