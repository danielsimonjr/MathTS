import { factoryChecks as is } from '@danielsimonjr/mathts-core/factory-substrate';
import type {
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
function nodeGuard<T>(test: (x: unknown) => boolean): (x: unknown) => x is T {
  return (x: unknown): x is T => test(x);
}
export const isOperatorNode = nodeGuard<OperatorNode>(is.isOperatorNode);
export const isFunctionNode = nodeGuard<FunctionNode>(is.isFunctionNode);
export const isSymbolNode = nodeGuard<SymbolNode>(is.isSymbolNode);
export const isConstantAstNode = nodeGuard<ConstantNode>(is.isConstantNode);
export const isArrayNode = nodeGuard<ArrayNode>(is.isArrayNode);
export const isObjectNode = nodeGuard<ObjectNode>(is.isObjectNode);
export const isAccessorNode = nodeGuard<AccessorNode>(is.isAccessorNode);
export const isIndexNode = nodeGuard<IndexNode>(is.isIndexNode);
