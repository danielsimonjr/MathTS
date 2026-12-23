/**
 * Issue #1619 rows 8 and 9: `symCumsum` and `symCumprod` (MATLAB `cumsum`/`cumprod` of symbolic
 * arrays). Oracle: the partial sums and products written out, and numeric cumulative values.
 */
import { describe, expect, it } from 'vitest';
import { symCumprod, symCumsum } from '../../../src/index.js';
import { near, valueOf } from '../calculus/ref-1619.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

describe('symCumsum and symCumprod', () => {
  const at = { x: 0.7, y: -1.3 };
  const v = ['x', 'x*y', 'sin(x)', 2];
  const n = v.map((e) => valueOf(String(e), at));
  it('partial sums and products of a vector', () => {
    const s = symCumsum(v) as (string | number)[];
    const p = symCumprod(v) as (string | number)[];
    let [sum, product] = [0, 1];
    n.forEach((e, i) => {
      near(valueOf(String(s[i]), at), (sum += e));
      near(valueOf(String(p[i]), at), (product *= e));
    });
  });
  it('the reverse direction', () => {
    const s = symCumsum(v, undefined, 'reverse') as (string | number)[];
    near(valueOf(String(s[1]), at), n[1] + n[2] + n[3]);
    near(valueOf(String(s[3]), at), n[3]);
  });
  it('columns by default, rows with dimension 2', () => {
    const m = [
      ['a', 'b'],
      ['c', 1],
    ];
    const text = (r: unknown): string[][] => (r as unknown[][]).map((row) => row.map(String));
    expect(text(symCumsum(m))).toEqual([
      ['a', 'b'],
      ['a + c', 'b + 1'],
    ]);
    expect(text(symCumprod(m, 2))).toEqual([
      ['a', 'a * b'],
      ['c', 'c'],
    ]);
  });
  it('numbers stay numbers; empty input', () => {
    expect(symCumsum([1, 2, 3])).toEqual([1, 3, 6]);
    expect(symCumprod([1, 2, 3])).toEqual([1, 2, 6]);
    expect(symCumsum([])).toEqual([]);
  });
  it('rejects wrong input', () => {
    expect(() => invokeRuntime(symCumsum, 'x')).toThrow(TypeError);
    expect(() => invokeRuntime(symCumsum, ['x'], 3)).toThrow(RangeError);
    expect(() => symCumsum([['a'], ['b', 'c']])).toThrow(RangeError);
  });
});
