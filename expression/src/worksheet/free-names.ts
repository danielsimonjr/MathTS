/**
 * Which names an expression reads from its scope, without the names that it binds itself.
 *
 * @packageDocumentation
 */

import { isSymbolNode } from '../guards/is.js';
import { assignedNames } from '../compiler/worksheet-nodes.js';
import { isFunctionTree, type MathNode } from '../node/Node.js';
import { isWorksheetNode } from '../node/worksheet-node-shape.js';
import { boundVariable } from './binders.js';

/** Functions that take a whole range or list: the position of that argument. */
const TAKES_RANGE: Readonly<Record<string, number>> = { elementOf: 1, rangeValues: 0 };

/**
 * The names whose single value the expression needs. A range variable among them makes the
 * expression run once per value. A name that is only read as a range, as `r` in `for i ∈ r` or
 * `∑(e, i, r)`, is not in the list.
 */
export function singleValueNames(root: MathNode): Set<string> {
  const names = new Set<string>();
  const walk = (node: MathNode, bound: ReadonlySet<string>): void => {
    if (isSymbolNode(node)) {
      if (!bound.has(node.name)) names.add(node.name);
      return;
    }
    const each = (child: MathNode, isRange: boolean, inner = bound): void => {
      if (!isRange || !isSymbolNode(child)) walk(child, inner);
    };
    const variable = boundVariable(node);
    if (variable !== undefined && isFunctionTree(node)) {
      const { args } = node;
      each(args[0] as MathNode, false, new Set([...bound, variable]));
      args.slice(2).forEach((arg) => each(arg, args.length === 3));
      return;
    }
    if (isFunctionTree(node) && isSymbolNode(node.fn)) {
      const range = Object.hasOwn(TAKES_RANGE, node.fn.name) ? TAKES_RANGE[node.fn.name] : -1;
      node.args.forEach((arg, i) => each(arg, i === range));
      return;
    }
    if (isWorksheetNode(node)) {
      const inner =
        node.kind === 'program' ? new Set([...bound, ...assignedNames(node, new Set())]) : bound;
      node.args.forEach((arg, i) => each(arg, node.kind === 'for' && i === 0, inner));
      return;
    }
    node.forEach((child) => walk(child, bound));
  };
  walk(root, new Set());
  return names;
}
