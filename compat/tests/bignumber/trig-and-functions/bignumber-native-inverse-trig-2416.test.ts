import * as compat from '@danielsimonjr/mathts-compat';
import { Decimal } from 'decimal.js';
import * as mathjs from 'mathjs';
import { describe, expect, it, vi } from 'vitest';

// #2416: finite BigNumber atan, asin, acos and atanh repeat the decimal.js
// chain natively and keep decimal.js only near a rounding boundary.
const NAMES = ['atan', 'asin', 'acos', 'atanh'] as const;
type Name = (typeof NAMES)[number];

function instances(precision: number, rounding: number) {
  const actual = compat.create(compat.all, { number: 'BigNumber', precision });
  const oracle = mathjs.create(mathjs.all, { number: 'BigNumber', precision });
  actual.BigNumber.config({ rounding });
  Reflect.get(oracle, 'BigNumber').config({ rounding });
  return { actual, oracle };
}

/** One unary function of an instance, typed for a BigNumber argument. */
function fn(math: object, name: Name): (x: unknown) => unknown {
  return Reflect.get(math, name) as (x: unknown) => unknown;
}

/** Whether the native chain runs at this precision (atan from 21 digits, atanh from 100). */
function nativeAt(name: Name, precision: number): boolean {
  return !(name === 'atan' && precision < 21) && !(name === 'atanh' && precision < 100);
}

function spyAll() {
  const spies = [...NAMES, 'ln', 'div', 'sqrt'].map((name) =>
    vi.spyOn(Decimal.prototype, name as 'atan')
  );
  return {
    called: () => spies.some((spy) => spy.mock.calls.length > 0),
    restore: () => spies.forEach((spy) => spy.mockRestore()),
  };
}

const CASES: ReadonlyArray<readonly [Name, string]> = [
  ['atan', '0.5'],
  ['atan', '-1.2345678912345'],
  ['atan', '37.5'],
  ['atan', '-3e40'],
  ['atan', '0.000123456789'],
  ['asin', '0.3123456789123'],
  ['asin', '-0.9'],
  ['asin', '0.99999999999999999999999999993'],
  ['acos', '0.3123456789123'],
  ['acos', '-0.99999999999999999999999999993'],
  ['acos', '0.0007'],
  ['atanh', '0.3123456789123'],
  ['atanh', '-0.95'],
  ['atanh', '0.0000000000004'],
];

describe('BigNumber inverse trig on the native path (#2416)', () => {
  for (const precision of [1, 16, 64, 200]) {
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      it(`matches mathjs at precision ${precision}, rounding ${rounding}`, () => {
        const { actual, oracle } = instances(precision, rounding);
        for (const [name, text] of CASES) {
          const expected = String(fn(oracle, name)(oracle.bignumber(text)));
          const spy = spyAll();
          try {
            const result = fn(actual, name)(actual.bignumber(text));
            expect([name, text, String(result)]).toEqual([name, text, expected]);
            // Below its benchmark band atan and atanh keep decimal.js.
            if (nativeAt(name, precision)) expect(spy.called()).toBe(false);
          } finally {
            spy.restore();
          }
        }
      });
    }
  }

  it('keeps the precision and rounding of a cloned operand constructor', () => {
    const { actual, oracle } = instances(20, 4);
    const Ctor = actual.BigNumber.clone({ precision: 45, rounding: 3 });
    const OracleCtor = Reflect.get(oracle, 'BigNumber').clone({ precision: 45, rounding: 3 });
    for (const [name, text] of CASES) {
      const expected = String(fn(oracle, name)(new OracleCtor(text)));
      const spy = spyAll();
      try {
        const result = fn(actual, name)(new Ctor(text));
        expect([name, text, String(result)]).toEqual([name, text, expected]);
        expect(result).toHaveProperty('constructor', Ctor);
        if (nativeAt(name, 45)) expect(spy.called()).toBe(false);
      } finally {
        spy.restore();
      }
    }
  });

  it('keeps decimal.js where the native digits sit near a rounding boundary', () => {
    // The text is tan(1/2) cut to 56 digits, so its atan lies within 1e-50 of 0.5: at 30 digits
    // the discarded digits are within the native margin of a boundary.
    const { actual, oracle } = instances(30, 4);
    const text = '0.54630248984379051325517946578028538329755172017979124616';
    const expected = oracle.atan(oracle.bignumber(text)).toString();
    const spy = vi.spyOn(Decimal.prototype, 'atan');
    try {
      expect(String(actual.atan(actual.bignumber(text)))).toBe(expected);
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('keeps decimal.js below the benchmark band of atan and atanh', () => {
    const { actual, oracle } = instances(16, 4);
    for (const name of ['atan', 'atanh'] as const) {
      const spy = vi.spyOn(Decimal.prototype, name);
      try {
        expect(String(fn(actual, name)(actual.bignumber('0.3')))).toBe(
          String(fn(oracle, name)(oracle.bignumber('0.3')))
        );
        expect(spy).toHaveBeenCalled();
      } finally {
        spy.mockRestore();
      }
    }
  });

  it('keeps decimal.js for custom exponent bounds and above precision 1000', () => {
    const { actual, oracle } = instances(16, 4);
    const Ctor = actual.BigNumber.clone({ precision: 40, minE: -100, maxE: 100 });
    const OracleCtor = Reflect.get(oracle, 'BigNumber').clone({
      precision: 40,
      minE: -100,
      maxE: 100,
    });
    const spy = vi.spyOn(Decimal.prototype, 'atan');
    try {
      expect(String(actual.atan(new Ctor('0.5')))).toBe(
        oracle.atan(new OracleCtor('0.5')).toString()
      );
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    const high = instances(1001, 4);
    const outcome = (f: () => unknown) => {
      try {
        return String(f());
      } catch (error) {
        return (error as Error).message;
      }
    };
    const atanh = vi.spyOn(Decimal.prototype, 'atanh');
    try {
      expect(outcome(() => high.actual.atanh(high.actual.bignumber('0.5')))).toBe(
        outcome(() => high.oracle.atanh(high.oracle.bignumber('0.5')))
      );
      expect(atanh).toHaveBeenCalled();
    } finally {
      atanh.mockRestore();
    }
  });
});
