import * as oracleNamed from 'mathjs';
import { all as oracleAll, create as createOracle, bignumber as oracleBignumber } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, BigNumber, bignumber, create } from '../../../src/index.js';
import { requireMembers } from '../../helpers/runtime-surface.js';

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

it('uses the same Decimal syntax and errors in named and instance constructors', () => {
  type DecimalCtor = new (...args: unknown[]) => { toString(): string };
  const decimalCtor = (value: unknown): DecimalCtor =>
    requireMembers<{ BigNumber: DecimalCtor }>({ BigNumber: value }, 'BigNumber').BigNumber;
  const actual = [decimalCtor(BigNumber), decimalCtor(create(all).BigNumber)];
  const expected = [
    decimalCtor(Reflect.get(oracleNamed, 'BigNumber')),
    decimalCtor(Reflect.get(createOracle(oracleAll), 'BigNumber')),
  ];
  const inputs = [
    [],
    [undefined],
    [null],
    [true],
    [false],
    [{}],
    [' -1 '],
    ['-bad'],
    ['+NaN'],
    ['1_2'],
    ['0x1.2p-3'],
    [-0],
    [1n],
  ];
  for (const [index, Ctor] of actual.entries()) {
    for (const args of inputs) {
      expect(outcome(() => new Ctor(...args), '')).toEqual(
        outcome(() => new expected[index](...args), '')
      );
    }
  }
});

it.each([8, 20, 24, 64, 100])(
  'matches binary exponents in instance BigNumbers at precision %d',
  (precision) => {
    const actual = create(all, { precision });
    const reference = createOracle(oracleAll!, { precision });
    const ReferenceBigNumber = Reflect.get(reference, 'BigNumber');
    const mantissas = ['0b1.01101', '-0o177', '0x1.123456789abcdef123456', '-0x0', '0x1'];
    for (const mantissa of mantissas) {
      for (const exponent of [-1000, -54, -53, -1, 0, 3, 53, 54, 67, 100, 1000]) {
        const text = `${mantissa}p${exponent}`;
        expect(actual.bignumber(text).valueOf(), text).toBe(reference.bignumber(text).valueOf());
        expect(new actual.BigNumber(text).valueOf(), text).toBe(
          new ReferenceBigNumber(text).valueOf()
        );
      }
    }
  }
);
