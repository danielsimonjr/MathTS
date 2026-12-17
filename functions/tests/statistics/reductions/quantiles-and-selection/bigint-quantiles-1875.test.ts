import { expect, it } from 'vitest';
import {
  quantileSeq,
  matrix,
  fraction,
  bignumber,
  evaluate,
  runWithConfig,
} from '../../../../dist/index.js';

it('uses exact quantile locations and bigint values for selections', () => {
  const base = 2n ** 90n;
  const data = [base + 3n, base, base + 2n, base + 1n];
  expect(quantileSeq(data, 2n)).toEqual([base + 1n, base + 2n]);
  expect(quantileSeq(matrix(data), 0.5)).toEqual(fraction(2n * base + 3n, 2n));
  expect(quantileSeq(data, 0.25, 'lower')).toBe(base);
  expect(quantileSeq(data, bignumber('0.25'), 'lower')).toEqual(bignumber(base));
  expect(quantileSeq([0n, 1n], 2n)).toEqual([fraction(1n, 3n), fraction(2n, 3n)]);
  expect(quantileSeq([0n, 10n], bignumber('0.20000000000000000001'))).toEqual(
    bignumber('2.0000000000000000001')
  );
  runWithConfig({ number: 'bigint' }, () =>
    expect(evaluate('quantileSeq([3,-1,5,7],2)')).toEqual([3n, 5n])
  );
});
