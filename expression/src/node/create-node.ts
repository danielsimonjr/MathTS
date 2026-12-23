/**
 * The public factory of the `Node` base class. It is apart from `Node.ts`, because its default
 * scope needs the compiler, and the compiler needs the node type.
 *
 * @packageDocumentation
 */

import { getDefaultMathScope } from '../evaluator/default-math-scope.js';
import { factory } from '../factory/factory.js';
import { createNodeBase } from './Node.js';

export const createNode = /* #__PURE__ */ factory(
  'Node',
  ['mathWithTransform'],
  createNodeBase,
  { isClass: true, isNode: true },
  (_supplied, missing) =>
    missing.includes('mathWithTransform') ? { mathWithTransform: getDefaultMathScope() } : {}
);
