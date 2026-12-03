import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([1, 3, 8, 64])('matches MathJS BigNumber mod at precision %d', (precision) => {
  const config = { precision };
  const instances = [
    [compat.create(compat.all, config), oracle.create(oracle.all, config)],
    [
      compat.create(
        {
          modDependencies: compat.modDependencies,
          bignumberDependencies: compat.bignumberDependencies,
        },
        config
      ),
      oracle.create(
        {
          modDependencies: oracle.modDependencies,
          bignumberDependencies: oracle.bignumberDependencies,
        },
        config
      ),
    ],
  ] as const;
  const values = ['-123.456789', '-12.5', '-0', '0', '2', '-2', 'Infinity', 'NaN', '1e90', '1e-90'];
  for (const [actual, expected] of instances) {
    for (const dividend of values) {
      for (const divisor of values) {
        const result = actual.mod(actual.bignumber(dividend), actual.bignumber(divisor));
        const reference = expected.mod(expected.bignumber(dividend), expected.bignumber(divisor));
        expect(String(result.valueOf()), `${dividend} mod ${divisor}`).toBe(reference.valueOf());
      }
    }
  }
});
