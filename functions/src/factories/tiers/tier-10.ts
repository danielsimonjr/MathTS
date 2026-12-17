import {
  factoryScope,
  createResultSet,
  createNode,
  createArrayNode,
  createObjectNode,
  createOperatorNode,
  createParenthesisNode,
  createRangeNode,
  createRelationalNode,
  createConditionalNode,
  createBlockNode,
  createConstantNode,
  createFunctionAssignmentNode,
  createAccessorNode,
  createAssignmentNode,
  createIndexNode,
  createSymbolNode,
  createFunctionNode,
  createParse,
  replacer,
} from '../dependencies.js';
import { isBounded, size, numeric } from './tier-01.js';
import { subset } from './tier-04.js';

// ---------------------------------------------------------------------------
// Expression node injection: build node constructors and inject into scope
// so that nodeOperations, subtract, divide, simplify, etc. can find them.
// ---------------------------------------------------------------------------

// Build a mathWithTransform proxy (full math scope used as a proxy for now)
const _mathWithTransform: Record<string, unknown> = { ...factoryScope };
factoryScope.mathWithTransform = _mathWithTransform;

// ResultSet class (needed by BlockNode)
const _ResultSet: ReturnType<typeof createResultSet> = createResultSet({});
factoryScope.ResultSet = _ResultSet;

// Base Node class
const _Node: ReturnType<typeof createNode> = createNode({ mathWithTransform: _mathWithTransform });
factoryScope.Node = _Node;

// Simple nodes
const _ArrayNode: ReturnType<typeof createArrayNode> = createArrayNode({ Node: _Node });
factoryScope.ArrayNode = _ArrayNode;

const _ObjectNode: ReturnType<typeof createObjectNode> = createObjectNode({ Node: _Node });
factoryScope.ObjectNode = _ObjectNode;

const _OperatorNode: ReturnType<typeof createOperatorNode> = createOperatorNode({ Node: _Node });
factoryScope.OperatorNode = _OperatorNode;

const _ParenthesisNode: ReturnType<typeof createParenthesisNode> = createParenthesisNode({
  Node: _Node,
});
factoryScope.ParenthesisNode = _ParenthesisNode;

const _RangeNode: ReturnType<typeof createRangeNode> = createRangeNode({ Node: _Node });
factoryScope.RangeNode = _RangeNode;

const _RelationalNode: ReturnType<typeof createRelationalNode> = createRelationalNode({
  Node: _Node,
});
factoryScope.RelationalNode = _RelationalNode;

const _ConditionalNode: ReturnType<typeof createConditionalNode> = createConditionalNode({
  Node: _Node,
});
factoryScope.ConditionalNode = _ConditionalNode;

const _BlockNode: ReturnType<typeof createBlockNode> = createBlockNode({
  ResultSet: _ResultSet,
  Node: _Node,
});
factoryScope.BlockNode = _BlockNode;

const _ConstantNode: ReturnType<typeof createConstantNode> = createConstantNode({
  Node: _Node,
  isBounded: isBounded,
});
factoryScope.ConstantNode = _ConstantNode;

const _FunctionAssignmentNode: ReturnType<typeof createFunctionAssignmentNode> =
  createFunctionAssignmentNode({
    typed: factoryScope.typed,
    Node: _Node,
  });
factoryScope.FunctionAssignmentNode = _FunctionAssignmentNode;

const _AccessorNode: ReturnType<typeof createAccessorNode> = createAccessorNode({
  subset: subset,
  Node: _Node,
});
factoryScope.AccessorNode = _AccessorNode;

const _AssignmentNode: ReturnType<typeof createAssignmentNode> = createAssignmentNode({
  subset: subset,
  matrix: factoryScope.matrix,
  Node: _Node,
});
factoryScope.AssignmentNode = _AssignmentNode;

const _IndexNode: ReturnType<typeof createIndexNode> = createIndexNode({
  Node: _Node,
  size: size,
});
factoryScope.IndexNode = _IndexNode;

const _SymbolNode: ReturnType<typeof createSymbolNode> = createSymbolNode({
  math: factoryScope,
  Node: _Node,
});
factoryScope.SymbolNode = _SymbolNode;

const _FunctionNode: ReturnType<typeof createFunctionNode> = createFunctionNode({
  math: factoryScope,
  Node: _Node,
  SymbolNode: _SymbolNode,
});
factoryScope.FunctionNode = _FunctionNode;

// Build the parse function
const _parseScope: Record<string, unknown> = {
  typed: factoryScope.typed,
  numeric: numeric,
  config: factoryScope.config,
  AccessorNode: _AccessorNode,
  ArrayNode: _ArrayNode,
  AssignmentNode: _AssignmentNode,
  BlockNode: _BlockNode,
  ConditionalNode: _ConditionalNode,
  ConstantNode: _ConstantNode,
  FunctionAssignmentNode: _FunctionAssignmentNode,
  FunctionNode: _FunctionNode,
  IndexNode: _IndexNode,
  ObjectNode: _ObjectNode,
  OperatorNode: _OperatorNode,
  ParenthesisNode: _ParenthesisNode,
  RangeNode: _RangeNode,
  RelationalNode: _RelationalNode,
  SymbolNode: _SymbolNode,
};
const _parse: ReturnType<typeof createParse> = createParse(
  _parseScope as Parameters<typeof createParse>[0]
);
factoryScope.parse = _parse;

// A string passed to a typed function that takes a Node (simplify, derivative, ...) becomes a
// Node through this parse. These functions match nodes with `instanceof` against the node classes
// built above, so the converter must come from this scope, not from another parse. The shared
// typed instance holds one converter per type pair and `createParse` registers none (#937).
// typed-function binds a converter when a function is built, so register before those functions
// are built. `override` lets a second load of this module in one process replace the first.
(
  factoryScope.typed as {
    addConversion(
      conversion: { from: string; to: string; convert: unknown },
      options?: { override?: boolean }
    ): void;
  }
).addConversion({ from: 'string', to: 'Node', convert: _parse }, { override: true });

// Math constants needed by some factories
factoryScope.pi = Math.PI;
factoryScope.tau = 2 * Math.PI;
factoryScope.i = new (factoryScope.Complex as new (re: number, im: number) => unknown)(0, 1);
factoryScope.e = Math.E;

// simplify deduplicates rule matches with JSON.stringify, so a bigint constant needs the bigint tag
factoryScope.replacer = replacer;

// 'math' for Chain — provide factoryScope itself as the math namespace
factoryScope.math = factoryScope;

export {
  _ConstantNode,
  _SymbolNode,
  _OperatorNode,
  _FunctionNode,
  _mathWithTransform,
  _AccessorNode,
  _ArrayNode,
  _AssignmentNode,
  _BlockNode,
  _ConditionalNode,
  _FunctionAssignmentNode,
  _IndexNode,
  _Node,
  _ObjectNode,
  _ParenthesisNode,
  _RangeNode,
  _RelationalNode,
  _ResultSet,
  _parse,
  _parseScope,
};
