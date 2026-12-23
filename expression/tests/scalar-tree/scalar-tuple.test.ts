/**
 * Several trees in one node (#1654). No other library has this node; the expected values
 * follow from its definition: the parts in order, and a complexity that is their sum.
 */
import { describe, it, expect } from 'vitest';
import {
  createScalarBuilder,
  mapScalar,
  scalarCanonicalKey,
  scalarTuple,
  scalarTupleParts,
} from '../../src/index.js';

const b = createScalarBuilder();
const [x, y] = [b.symbol('x'), b.symbol('y')];
const sum = b.op('+', [x, b.number(2)]);

describe('scalarTuple', () => {
  it('keeps the parts and their order', () => {
    const pair = scalarTuple([sum, y]);
    expect(scalarTupleParts(pair)).toEqual([sum, y]);
    expect(scalarTupleParts(scalarTuple([x]))).toEqual([x]);
    expect(scalarCanonicalKey(pair)).not.toBe(scalarCanonicalKey(scalarTuple([y, sum])));
    expect(scalarCanonicalKey(pair)).toBe(
      scalarCanonicalKey(scalarTuple([b.op('+', [b.number(2), x]), y]))
    );
    const parts = [x];
    const copy = scalarTuple(parts);
    parts.push(y);
    expect(scalarTupleParts(copy)).toEqual([x]);
  });

  it('is a tree that the tree functions walk', () => {
    const swapped = mapScalar(scalarTuple([sum, y]), (node) =>
      node.kind === 'symbol' && node.name === 'x' ? y : node
    );
    expect(scalarTupleParts(swapped)).toEqual([b.op('+', [y, b.number(2)]), y]);
  });

  it('knows other nodes and rejects no parts', () => {
    expect(scalarTupleParts(sum)).toBeUndefined();
    expect(scalarTupleParts(x)).toBeUndefined();
    expect(() => scalarTuple([])).toThrow(RangeError);
  });
});
