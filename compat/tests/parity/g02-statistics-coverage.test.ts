import { describe, it, expect } from 'vitest';
import { createCompatArg } from '../../src/mathjs-parity-g02.js';
import { BigNumber as CompatBigNumber } from '../../src/bignumber.js';

describe('additional G02 guards', () => {
  const echo = (...args: unknown[]): unknown => args[0];

  it('createCompatArg uses pi for negative BigNumber inputs', () => {
    const arg = createCompatArg(
      echo,
      CompatBigNumber,
      () => 20,
      (_p, build) => build(),
      () => 3.14159
    );
    const out = arg(new CompatBigNumber(-2)) as CompatBigNumber;
    expect(Number(out.toString())).toBeCloseTo(3.14159, 3);
  });
});
