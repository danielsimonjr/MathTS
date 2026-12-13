import { describe, it, expect } from 'vitest';
import { createCompatArg } from '../../src/parity/mathjs-parity-g02.js';
import { all, create } from '../../src/index.js';
import * as mathjs from 'mathjs';

describe('additional G02 guards', () => {
  it('createCompatArg uses the BigNumber constructor’s precision for pi', () => {
    const options = { precision: 20 };
    const constructor = create(all, options).BigNumber;
    const reference = mathjs.create(mathjs.all, options);
    const arg = createCompatArg(constructor);
    expect(String(arg(new constructor(-2)))).toBe(String(reference.arg(reference.bignumber(-2))));
  });
});
