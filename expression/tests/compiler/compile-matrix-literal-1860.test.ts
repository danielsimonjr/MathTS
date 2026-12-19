import { fixtureNode } from '../helpers/fixture-node.js';
import { describe, it, expect } from 'vitest';
import { compile } from '../../src/compiler/compile.js';
import type { MathNode } from '../../src/node/Node.js';

/**
 * #1860: the compiler's matrix-literal host setting (the symbol
 * `mathts.expression.matrixLiterals` on the math namespace). With the setting on, a literal is
 * `math.matrix(rows)`; a literal nested directly in another is evaluated to plain rows and only
 * the outermost one calls `math.matrix`, once.
 */
const MATRIX_LITERALS = Symbol.for('mathts.expression.matrixLiterals');

function constantNode(value: unknown): MathNode {
  return fixtureNode({ type: 'ConstantNode', isConstantNode: true, value });
}

function arrayNode(items: MathNode[]): MathNode {
  return fixtureNode({ type: 'ArrayNode', isArrayNode: true, items });
}

function functionNode(fnName: string, args: MathNode[]): MathNode {
  const fn = { type: 'SymbolNode', isSymbolNode: true, name: fnName };
  return fixtureNode({
    type: 'FunctionNode',
    isFunctionNode: true,
    fn,
    args,
    name: fnName,
  });
}

function mathWith(on: boolean): { math: Record<string, unknown>; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const math: Record<string, unknown> = {
    matrix: (rows: unknown[]) => {
      calls.push(rows);
      return { matrixOf: rows };
    },
    identity: (x: unknown) => x,
  };
  Object.defineProperty(math, MATRIX_LITERALS, { value: () => on });
  return { math, calls };
}

const nested = arrayNode([
  arrayNode([constantNode(1), constantNode(2)]),
  arrayNode([constantNode(3), constantNode(4)]),
]);

describe('#1860 matrix literals in the compiler', () => {
  it('without the setting a literal is an Array', () => {
    const { math, calls } = mathWith(false);
    expect(compile(nested, math).evaluate()).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(calls).toEqual([]);
  });

  it('a nested literal calls math.matrix once, with the plain rows', () => {
    const { math, calls } = mathWith(true);
    expect(compile(nested, math).evaluate()).toEqual({
      matrixOf: [
        [1, 2],
        [3, 4],
      ],
    });
    expect(calls).toHaveLength(1);
  });

  it('a literal that is a function argument inside a literal is its own matrix', () => {
    const { math, calls } = mathWith(true);
    const node = arrayNode([functionNode('identity', [arrayNode([constantNode(1)])])]);
    expect(compile(node, math).evaluate()).toEqual({ matrixOf: [{ matrixOf: [1] }] });
    expect(calls).toHaveLength(2);
  });
});
