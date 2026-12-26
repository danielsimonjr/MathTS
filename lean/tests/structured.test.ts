import { describe, it, expect } from 'vitest';
import { parse } from '@danielsimonjr/mathts-functions';
import { toLeanExpression } from '../src/write/structured.js';

const convert = (s: string) => toLeanExpression(parse(s), { type: 'Rat', decimals: 'exact' });
describe('structured exports', () => {
  it('shares generated variables across matrix entries and finite sums', () => {
    const matrix = convert('[x,y;sum([x,y]),y/x]');
    expect(matrix.shape).toEqual([2, 2]);
    expect(matrix.variables).toEqual([
      { name: 'x', lean: 'x0' },
      { name: 'y', lean: 'x1' },
    ]);
    expect(matrix.term).toContain('(x1 / x0)');
    expect(matrix.nonzero).toEqual(['x0']);
  });
  it('requires only the selected conditional arm to be defined', () => {
    const e = convert('x == 0 ? 0 : 1/x');
    expect(e.nonzero[0]).toContain('then (1 : Rat) else x0');
    expect(convert('x < 0 ? 1/x : 0').nonzero[0]).toContain('then x0 else (1 : Rat)');
  });
  it('preserves chained comparison order', () => {
    expect(convert('x < y <= x').term).toBe('((x0 < x1) ∧ (x1 ≤ x0))');
    expect(convert('x != y').sort).toBe('proposition');
  });
  it('rejects unknown functions, bad shapes and unsupported carriers', () => {
    for (const text of ['cos(0)', 'sum(x)', '[1,2]', 'x ? 1 : 0'])
      expect(() => convert(text)).toThrow();
    const row = (n: number) => ({
      type: 'ArrayNode',
      items: Array(n).fill({ type: 'ConstantNode', value: 1 }),
    });
    expect(() =>
      toLeanExpression(
        { type: 'ArrayNode', items: [row(1), row(2)] },
        { type: 'Int', decimals: 'reject' }
      )
    ).toThrow(/Ragged/);
    expect(() => toLeanExpression(parse('x'), { type: 'CommRing', decimals: 'exact' })).toThrow();
  });
});
