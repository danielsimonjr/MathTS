import { all as oracleAll, create as createOracle, bignumber as oracleBignumber } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, bignumber, create } from '../../src/index.js';

function outcome(convert: (value: string) => { toString(): string }, value: string) {
  try {
    return { value: convert(value).toString() };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      constructor: error.constructor,
      name: error.name,
      message: error.message,
      fields: Object.keys(error),
    };
  }
}

describe('compatibility BigNumber string syntax (#1850)', () => {
  const math = create(all);
  const oracle = createOracle(oracleAll);

  it.each([
    '',
    'x',
    '+x',
    '1e+',
    ' 2 ',
    'nan',
    'infinity',
    '1_2x',
    '1__2',
    '2_000',
    '1_2.3_4',
    '1e1_0',
    '0b1_0',
    '0o1_7',
    '0x1_0',
    '0xA_B',
    '+NaN',
    '-Infinity',
  ])('matches the public string conversion of %j', (text) => {
    expect(outcome(bignumber, text)).toEqual(outcome(oracleBignumber, text));
    expect(outcome(math.bignumber, text)).toEqual(outcome(oracle.bignumber, text));
  });
});
