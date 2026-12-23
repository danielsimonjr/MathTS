/**
 * The operators that bind a variable: in `∑(k^2, k, 1, n)` the `k` belongs to the sum.
 *
 * @packageDocumentation
 */

import { isFunctionNode, isSymbolNode } from '../guards/is.js';
import type { MathNode } from '../node/Node.js';

/** The sign and the ASCII name of each binding operator. The bound variable is its 2nd argument. */
export const BINDING_OPERATORS: Readonly<Record<string, string>> = /* @__PURE__ */ Object.freeze({
  '∑': 'sumOver',
  '∏': 'productOver',
  '∫': 'integralOver',
  '∂': 'derivativeOf',
  lim: 'limitOf',
});

const NAMES: ReadonlySet<string> = /* @__PURE__ */ new Set(
  Object.entries(BINDING_OPERATORS).flat()
);

/** The variable that a call binds, or `undefined` for any other node. */
export function boundVariable(node: MathNode): string | undefined {
  if (!isFunctionNode(node) || !isSymbolNode(node.fn) || !NAMES.has(node.fn.name)) return undefined;
  const variable = node.args[1];
  return isSymbolNode(variable) ? variable.name : undefined;
}
