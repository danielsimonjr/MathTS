import { createNode } from '../../src/node/create-node.js';
import type { MathNode } from '../../src/node/Node.js';
const Node = createNode({ mathWithTransform: {} });
/** Preserve fixture getters and flags on a real node, including a custom traversal when supplied. */
export function fixtureNode(fields: object): MathNode {
  return Object.defineProperties(
    Object.assign(new Node(), { toString: Object.prototype.toString }),
    Object.getOwnPropertyDescriptors(fields)
  );
}
