import { all as oracleAll, create as createOracle, bignumber as oracleBignumber } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, BigNumber, bignumber, create } from '../../../src/index.js';

describe('instance BigNumber constructor names (#1850)', () => {
  it('exposes the MathJS constructor name while keeping instance precision separate', () => {
    const first = create(all, { precision: 20 });
    const second = create(all, { precision: 40 });
    const oracle = createOracle(oracleAll, { precision: 20 });
    for (const value of [first.bignumber('2'), first.evaluate('bignumber(2)/3')]) {
      expect((value as object).constructor.name).toBe(oracle.bignumber('2').constructor.name);
      expect(value).toBeInstanceOf(first.BigNumber);
      expect(value).not.toBeInstanceOf(second.BigNumber);
    }
    expect(first.evaluate('bignumber(2)/3')?.toString()).toBe(
      oracle.evaluate('bignumber(2)/3').toString()
    );
  });
});

describe('named BigNumber constructor name (#1850)', () => {
  it('exposes the same constructor name on the public class and its results', () => {
    const expected = oracleBignumber('1.25');
    const actual = bignumber('1.25');
    expect(BigNumber.name).toBe(expected.constructor.name);
    expect(actual.constructor).toBe(BigNumber);
    expect(actual.plus(1).constructor).toBe(BigNumber);
    expect(actual.toString()).toBe(expected.toString());
  });
});
