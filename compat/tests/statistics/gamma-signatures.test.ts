import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '../../src/index.js';
import { requireMembers } from '../helpers/runtime-surface.js';

type Unary = (value: unknown) => unknown;
interface GammaSurface {
  gamma: Unary & { signatures: Record<string, Unary> };
  lgamma: Unary & { signatures: Record<string, Unary> };
  typed: { find(fn: Unary, signature: string): Unary };
  complex(re: number, im: number): { re: number; im: number };
  bignumber(value: number): object;
  fraction(n: number, d: number): object;
}

describe.each([
  ['named', compat, mathjs],
  [
    'precision 5',
    compat.create(compat.all, { precision: 5 }),
    mathjs.create(mathjs.all, { precision: 5 }),
  ],
  [
    'precision 48',
    compat.create(compat.all, { precision: 48 }),
    mathjs.create(mathjs.all, { precision: 48 }),
  ],
] as const)('%s gamma signatures', (_name, api, oracle) => {
  const actual = requireMembers<GammaSurface>(api, 'gamma', 'lgamma', 'typed');
  const expected = requireMembers<GammaSurface>(oracle, 'gamma', 'lgamma', 'typed');
  for (const name of ['gamma', 'lgamma'] as const) {
    it(name, () => {
      const fn = actual[name];
      const reference = expected[name];
      expect(Object.keys(fn.signatures)).toEqual(Object.keys(reference.signatures));
      expect(fn(2n)).toBe(reference(2n));
      for (const value of [1n << 80n, [], actual.fraction(1, 2)]) {
        expect(() => fn(value)).toThrow(caught(() => reference(value)));
      }
      expect(actual.typed.find(fn, 'number')(3)).toBe(expected.typed.find(reference, 'number')(3));
      const complex = actual.complex(2, 3);
      const oracleResult = expected.typed.find(
        reference,
        'Complex'
      )(expected.complex(2, 3)) as typeof complex;
      for (const call of [actual.typed.find(fn, 'Complex'), fn.signatures.Complex]) {
        const result = call(complex) as typeof complex;
        expect(Object.getPrototypeOf(result)).toBe(Object.getPrototypeOf(complex));
        expect(result.re).toBeCloseTo(oracleResult.re, 14);
        expect(result.im).toBeCloseTo(oracleResult.im, 14);
      }
      for (const call of [fn, actual.typed.find(fn, 'BigNumber'), fn.signatures.BigNumber]) {
        for (const value of [2, 34, 101, NaN, -Infinity, 1.5]) {
          const input = actual.bignumber(value);
          const other = expected.bignumber(value);
          if (name === 'lgamma' || value === 1.5) {
            expect(() => call(input)).toThrow(caught(() => reference(other)));
          } else {
            const result = call(input);
            expect(Object.getPrototypeOf(result)).toBe(Object.getPrototypeOf(input));
            expect(String(result)).toBe(String(reference(other)));
          }
        }
      }
    });
  }
});

function caught(call: () => unknown): Error {
  try {
    call();
  } catch (error) {
    return error as Error;
  }
  throw new Error('Expected mathjs to reject this input');
}

it('keeps saved gamma signatures bound to the current precision of their owner', () => {
  const instance = compat.create(compat.all, { precision: 5 });
  const oracle = mathjs.create(mathjs.all, { precision: 5 });
  const api = requireMembers<GammaSurface>(instance, 'gamma', 'typed', 'bignumber');
  const gamma = api.typed.find(api.gamma, 'BigNumber');
  const foreign = mathjs.bignumber(101);
  for (const precision of [5, 27, 8]) {
    instance.config({ precision });
    oracle.config({ precision });
    const result = gamma(foreign);
    expect(Object.getPrototypeOf(result)).toBe(Object.getPrototypeOf(api.bignumber(1)));
    expect(String(result)).toBe(String(oracle.gamma(oracle.bignumber(101))));
  }
});
