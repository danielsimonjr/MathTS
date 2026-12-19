import { requireMembers } from '../helpers/runtime-surface.js';
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '../../src/index.js';

type Call = (...args: unknown[]) => unknown;
interface Surface {
  complex: Call & { signatures: Record<string, Call> };
  Complex: { ZERO: unknown };
  typed: { find(fn: Call, signature: string): Call };
  bignumber(value: string): unknown;
  fraction(n: number, d: number): unknown;
  matrix(values: unknown[]): unknown;
  sparse(values: unknown[]): unknown;
}

const samples = (api: Surface): Record<string, unknown[]> => ({
  '': [],
  number: [-3.5],
  'number,number': [0, -4],
  'BigNumber,BigNumber': [api.bignumber('9007199254740993'), api.bignumber('1.0000000000000003')],
  Fraction: [api.fraction(2, 7)],
  Complex: [api.complex(2, 3)],
  string: ['-2+4i'],
  null: [null],
  Object: [{ r: 2, phi: Math.PI / 3 }],
  Array: [[[api.fraction(2, 7), '3i']]],
  Matrix: [api.matrix([[2, '3i']])],
});

function outcome(run: () => unknown) {
  try {
    return JSON.stringify(run());
  } catch (error) {
    const { name, message } = error as Error;
    return [name, message];
  }
}

describe.each([
  ['named', compat, mathjs],
  ['full', compat.create(compat.all), mathjs.create(mathjs.all)],
] as const)('%s complex constructor', (_name, instance, oracle) => {
  const actual = requireMembers<Surface>(instance, 'complex', 'Complex');
  const expected = requireMembers<Surface>(oracle, 'complex', 'Complex');

  it('exposes each MathJS signature and constructs the same value through direct lookup', () => {
    const keys = Object.keys(expected.complex.signatures);
    expect(Object.keys(actual.complex.signatures)).toEqual(keys);
    const inputs = samples(actual);
    const oracleInputs = samples(expected);
    for (const key of keys) {
      const oracleResult = expected.typed.find(expected.complex, key)(...oracleInputs[key]);
      for (const call of [
        actual.complex,
        actual.complex.signatures[key],
        actual.typed.find(actual.complex, key),
      ]) {
        const result = call(...inputs[key]);
        expect(JSON.stringify(result)).toBe(JSON.stringify(oracleResult));
        if (key === '') expect(result).toBe(actual.Complex.ZERO);
        if (key === 'Complex') expect(result).not.toBe(inputs.Complex[0]);
      }
    }
  });

  it('preserves exact-number conversions, sparse storage and invalid argument diagnostics', () => {
    function inputs(api: Surface): unknown[][] {
      const decimal = api.bignumber('1.234');
      const fraction = api.fraction(1, 3);
      return [
        [decimal],
        [decimal, 2],
        [fraction, fraction],
        [
          api.sparse([
            [1, 0],
            [0, 2],
          ]),
        ],
        ['invalid'],
        [{}],
        [undefined],
        [1, 2, 3],
      ];
    }
    inputs(actual).forEach((args, index) => {
      expect(outcome(() => actual.complex(...args))).toEqual(
        outcome(() => expected.complex(...inputs(expected)[index]))
      );
    });
  });
});
