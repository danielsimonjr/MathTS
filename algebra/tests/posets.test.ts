import { describe, it, expect } from 'vitest';
import { finitePoset } from '../src/index.js';

describe('finite orders and lattices (SageMath 10.6 posets/posets.py)', () => {
  it('finds covers, ranks and bounds in the five-element diamond', () => {
    const p = finitePoset(5, [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 4],
      [2, 4],
      [3, 4],
      [0, 4],
      [0, 4],
    ]);
    expect(p.covers).toEqual([
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 4],
      [2, 4],
      [3, 4],
    ]);
    expect(p.ranks).toEqual([0, 1, 1, 1, 2]);
    expect(p.meet(1, 2)).toBe(0);
    expect(p.join(2, 3)).toBe(4);
    expect(p.join(2, 2)).toBe(2);
    expect(p.moebius(0, 4)).toBe(2n);
    expect(p.moebius(1, 2)).toBe(0n);
  });
  it('inverts the zeta matrix even when labels are out of order', () => {
    const p = finitePoset(6, [
      [5, 2],
      [5, 1],
      [5, 3],
      [1, 0],
      [2, 0],
      [3, 0],
      [0, 4],
    ]);
    expect(p.ranks).toEqual([2, 1, 1, 1, 3, 0]);
    for (let i = 0; i < p.size; i++)
      for (let j = 0; j < p.size; j++) {
        let sum = 0n;
        for (let k = 0; k < p.size; k++) if (p.leq(k, j)) sum += p.moebius(i, k);
        expect(sum).toBe(i === j ? 1n : 0n);
      }
  });
  it('lists exactly the five extensions and enforces a result budget', () => {
    const p = finitePoset(5, [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [2, 4],
    ]);
    expect(p.linearExtensions(5)).toEqual([
      [0, 1, 2, 3, 4],
      [0, 1, 2, 4, 3],
      [0, 2, 1, 3, 4],
      [0, 2, 1, 4, 3],
      [0, 2, 4, 1, 3],
    ]);
    expect(() => p.linearExtensions(4)).toThrow(/exceeded/);
    expect(() => p.linearExtensions(0)).toThrow(/limit/);
    expect(finitePoset(0, []).linearExtensions()).toEqual([[]]);
  });
  it('distinguishes unranked orders and nonunique bounds', () => {
    expect(
      finitePoset(5, [
        [0, 1],
        [0, 2],
        [1, 4],
        [2, 3],
        [3, 4],
      ]).ranks
    ).toBeNull();
    const p = finitePoset(5, [
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
    ]);
    expect(p.meet(2, 3)).toBeNull();
    expect(p.join(0, 1)).toBeNull();
    expect(p.join(0, 4)).toBeNull();
    expect(p.ranks).toEqual([0, 0, 1, 1, 0]);
  });
  it('rejects cycles and invalid elements', () => {
    expect(() => finitePoset(2, [[1, 1]])).toThrow(/cycle/);
    expect(() =>
      finitePoset(3, [
        [0, 2],
        [2, 1],
        [1, 0],
      ])
    ).toThrow(/cycle/);
    expect(() => finitePoset(2, [[0, 2]])).toThrow(/range/);
    expect(() => finitePoset(129, [])).toThrow(/128/);
    expect(() => finitePoset(1, []).meet(0, -1)).toThrow(/range/);
  });
});
