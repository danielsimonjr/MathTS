import type { OperatorNodeOp, OperatorNodeFn } from '../../../../types/index.js';
import { factoryChecks as is } from '@danielsimonjr/mathts-core/factory-substrate';
import type {
  MathNode,
  ParenthesisNode,
  SymbolNode,
  ConstantNode,
  OperatorNode,
  ArrayNode,
  AccessorNode,
  IndexNode,
  ObjectNode,
  FunctionNode,
} from '../node-types.js';

/**
 * Structural node guards, narrowed to the node types of this file. They test the
 * node's flag and its constructor prototype (see core/src/factory-substrate/predicates/factory-guards.ts) and never its class,
 * so a node built by another parse is matched like an own node (#937).
 */
function nodeGuard<T>(test: (x: unknown) => boolean): (x: unknown) => x is T;
function nodeGuard(test: (x: unknown) => boolean) {
  return test;
}
export const isOperatorNode = nodeGuard<OperatorNode<OperatorNodeOp, OperatorNodeFn>>(
  is.isOperatorNode
);
export const isFunctionNode = nodeGuard<FunctionNode & { name: string }>(is.isFunctionNode);
export const isSymbolNode = nodeGuard<SymbolNode>(is.isSymbolNode);
export const isConstantAstNode = nodeGuard<ConstantNode>(is.isConstantNode);
export const isArrayNode = nodeGuard<ArrayNode>(is.isArrayNode);
export const isObjectNode = nodeGuard<ObjectNode>(is.isObjectNode);
export const isAccessorNode = nodeGuard<AccessorNode>(is.isAccessorNode);
export const isIndexNode = nodeGuard<IndexNode>(is.isIndexNode);

/** Match a complete expression node from a factory or parser. */
export const isNode = nodeGuard<MathNode>(is.isNode);
/** Match a parenthesized expression across parser instances. */
export const isParenthesisNode = nodeGuard<ParenthesisNode>(is.isParenthesisNode);
/** Match constants without assuming a numeric payload. */
export const isConstantNode = nodeGuard<MathNode & { value: unknown }>(is.isConstantNode);
