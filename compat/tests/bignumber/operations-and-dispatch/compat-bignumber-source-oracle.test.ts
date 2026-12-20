import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';
import { all, create } from '../../../src/index.js';
import { requireMembers } from '../../helpers/runtime-surface.js';

// Source-level oracle for the compat Decimal class (#2416 coverage). Most parity tests import
// the built package, which the coverage report excludes, so these cases drive `src/` directly
// and compare every observable with decimal.js 10.6, the engine of the pinned mathjs.
type Settings = { precision?: number; rounding?: number; modulo?: number; toExpPos?: number };
type AnyDecimal = {
  d: number[];
  e: number;
  s: number;
  toString(): string;
  valueOf(): string;
  toJSON(): string;
  toSD(n?: number, mode?: number): AnyDecimal;
  precision(flag?: unknown): number;
  mod(other: unknown): AnyDecimal;
  toBinary(sd?: number, mode?: number): string;
  toOctal(sd?: number, mode?: number): string;
  toHex(sd?: number, mode?: number): string;
};
type AnyCtor = {
  new (value: unknown): AnyDecimal;
  clone(settings: Settings): AnyCtor;
  sum(...values: unknown[]): AnyDecimal;
  fromJSON?(json: { value: string }): AnyDecimal;
};

const base = requireMembers<{ BigNumber: AnyCtor }>(create(all), 'BigNumber').BigNumber;
const pair = (settings: Settings): [AnyCtor, AnyCtor] => [
  base.clone(settings),
  requireMembers<AnyCtor>(Decimal.clone(settings as Decimal.Config), 'clone', 'sum'),
];
const outcome = (run: () => unknown): string => {
  try {
    return String(run());
  } catch (error) {
    return `throws ${(error as Error).message}`;
  }
};

describe('compat Decimal source behaviour against decimal.js', () => {
  it('sums at the constructor precision', () => {
    for (const precision of [1, 5, 20]) {
      for (const rounding of [0, 3, 4, 6]) {
        const [C, D] = pair({ precision, rounding });
        for (const terms of [
          ['1', '2e-30', '-0.5'],
          ['123.456', '-123.455'],
          ['-0', '0'],
          ['9.99', '0.019'],
        ]) {
          expect(String(C.sum(...terms))).toBe(String(D.sum(...terms)));
        }
      }
    }
  });

  it('counts significant digits with every accepted flag and rejects others', () => {
    const [C, D] = pair({});
    for (const text of ['123.456', '1200', '0.00120', '-5e10']) {
      for (const flag of [undefined, true, false, 0, 1]) {
        expect(new C(text).precision(flag)).toBe(new D(text).precision(flag));
      }
      for (const flag of [2, 'x', null]) {
        expect(outcome(() => new C(text).precision(flag))).toBe(
          outcome(() => new D(text).precision(flag))
        );
      }
    }
  });

  it('formats and rounds values whose leading coefficient word is missing', () => {
    for (const toExpPos of [4, 21]) {
      for (const input of ['12345678', '-12345678', '1.000000000000001e-50', '9876543210987654']) {
        const [C, D] = pair({ precision: 64, toExpPos });
        const x = new C(input);
        const y = new D(input);
        delete (x.d as Partial<number[]>)[0];
        delete (y.d as Partial<number[]>)[0];
        expect(String(x)).toBe(String(y));
        for (const n of [1, 2, 3, 7, 8, 9, 15]) {
          for (const mode of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
            const z = x.toSD(n, mode);
            const r = y.toSD(n, mode);
            expect([z.e, z.s, z.valueOf()], `${input} toSD(${n}, ${mode})`).toEqual([
              r.e,
              r.s,
              r.valueOf(),
            ]);
          }
        }
        expect(outcome(() => x.toSD(0))).toBe(outcome(() => y.toSD(0)));
        expect(outcome(() => x.toSD(3, 9))).toBe(outcome(() => y.toSD(3, 9)));
      }
    }
  });

  it('writes radix text with and without significant digits', () => {
    const [C, D] = pair({ precision: 12, rounding: 4 });
    for (const text of ['10', '-0', '0', '255.75', '-1e-7', 'Infinity', 'NaN']) {
      for (const sd of [undefined, 1, 3, 9]) {
        for (const mode of [undefined, 0, 1, 6]) {
          for (const method of ['toBinary', 'toOctal', 'toHex'] as const) {
            expect(
              outcome(() => new C(text)[method](sd, mode)),
              `${text} ${method}`
            ).toBe(outcome(() => new D(text)[method](sd, mode)));
          }
        }
      }
      expect(outcome(() => new C(text).toHex(0))).toBe(outcome(() => new D(text).toHex(0)));
    }
  });

  it('takes the remainder in every modulo mode', () => {
    for (const modulo of [0, 1, 3, 6, 9]) {
      const [C, D] = pair({ precision: 20, modulo });
      for (const [a, b] of [
        ['7', '3'],
        ['-7', '3'],
        ['7.5', '-2'],
        ['-0', '5'],
        ['1e20', '7'],
      ]) {
        expect(String(new C(a).mod(b)), `${a} mod ${b} (${modulo})`).toBe(String(new D(a).mod(b)));
      }
    }
  });

  it('keeps writable exponent and toJSON fields on an instance', () => {
    const [C] = pair({});
    const x = new C('1.5');
    x.e = 3;
    expect(x.e).toBe(3);
    const custom = (): string => 'custom';
    Reflect.set(x, 'toJSON', custom);
    expect(x.toJSON()).toBe('custom');
    expect(Object.keys(x)).toContain('toJSON');
    // As in mathjs, the instance class has fromJSON and a clone does not.
    expect(typeof (C as { fromJSON?: unknown }).fromJSON).toBe('undefined');
    const parsed = (base as Required<AnyCtor>).fromJSON({ value: '2.5' });
    expect(String(parsed)).toBe('2.5');
  });
});
