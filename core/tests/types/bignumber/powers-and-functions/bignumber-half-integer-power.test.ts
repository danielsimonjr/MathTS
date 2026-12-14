import { expect, it } from 'vitest';
import { BigNumber } from '../../../../src/types/bignumber/bignumber.js';

it('rounds exact half-integer powers according to the configured tie rule', () => {
  const config = BigNumber.config();
  try {
    const base = BigNumber.from('0.25');
    BigNumber.config({ precision: 3, rounding: 'halfUp' });
    expect(base.pow(2.5).toString()).toBe('0.0313');
    expect(base.pow(BigNumber.from('-2.5')).toString()).toBe('32');
    BigNumber.config({ rounding: 'halfEven' });
    expect(base.pow(BigNumber.from('2.5')).toString()).toBe('0.0312');
    expect(BigNumber.from('0.04').pow(BigNumber.from('1.5')).toString()).toBe('0.008');
  } finally {
    BigNumber.config(config);
  }
});
