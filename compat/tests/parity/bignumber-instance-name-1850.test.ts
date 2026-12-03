import { all as oracleAll, create as createOracle } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, create } from '../../src/index.js';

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
