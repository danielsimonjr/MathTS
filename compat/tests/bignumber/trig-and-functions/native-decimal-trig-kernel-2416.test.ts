import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, create } from '../../../src/index.js';
import {
  NATIVE_CIRCULAR_TRIG_MAX_PRECISION,
  NATIVE_HYPERBOLIC_TRIG_MAX_PRECISION,
  NATIVE_INVERSE_TRIG_MAX_PRECISION,
  nativeForwardCircularTrig,
  nativeForwardHyperbolicTrig,
  nativeInverseTrig,
  type NativeForwardCircularTrigName,
  type NativeForwardHyperbolicTrigName,
  type NativeInverseTrigName,
} from '@danielsimonjr/mathts-core/internal';

// Direct checks of the native inverse-trig kernel (#2416) against the Decimal methods of the
// pinned mathjs BigNumber. A native result must equal Decimal's digits exactly; `undefined`
// means the caller keeps the Decimal path.
const MathjsBigNumber = Reflect.get(mathjs, 'BigNumber') as {
  clone(settings: object): new (value: string) => {
    atan(): { toString(): string };
    asin(): { toString(): string };
    acos(): { toString(): string };
    atanh(): { toString(): string };
    asinh(): { toString(): string };
    acosh(): { toString(): string };
  };
};

const ARGUMENTS = [
  '0.5',
  '-0.5',
  '0.123456789012345678901234567890123',
  '-0.987654321',
  '0.99999999999999999999999987',
  '-0.9999999999',
  '1e-9',
  '-3.25e-27',
  '7e-80',
  '0.7071067811865475244008443621',
  '0.000123',
];
const ATAN_ONLY = ['2', '-37.5', '123456789.123456789', '9.99e40', '-1.0000000000001'];

function reference(name: NativeInverseTrigName, x: string, precision: number, rounding: number) {
  const D = MathjsBigNumber.clone({ precision, rounding });
  return new D(x)[name]().toString();
}

function check(name: NativeInverseTrigName, x: string, precision: number, rounding: number) {
  const native = nativeInverseTrig(name, x, precision, rounding);
  if (native === undefined) return false;
  const D = MathjsBigNumber.clone({ precision, rounding });
  expect(new D(native).toString(), `${name}(${x}) @ ${precision}/${rounding}`).toBe(
    reference(name, x, precision, rounding)
  );
  return true;
}

describe('nativeInverseTrig kernel against Decimal digits (#2416)', () => {
  it('matches every rounding mode across the native precision bands', () => {
    let native = 0;
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const precision of [1, 7, 21, 40, 100, 150]) {
        for (const x of ARGUMENTS) {
          for (const name of ['atan', 'asin', 'acos', 'atanh'] as const) {
            if (check(name, x, precision, rounding)) native++;
          }
        }
        for (const x of ATAN_ONLY) if (check('atan', x, precision, rounding)) native++;
      }
    }
    expect(native).toBeGreaterThan(900);
  }, 120_000);

  it('declines inputs outside its proven domain', () => {
    expect(nativeInverseTrig('atan', '0.5', 0, 4)).toBeUndefined();
    expect(nativeInverseTrig('atan', '0.5', NATIVE_INVERSE_TRIG_MAX_PRECISION + 1, 4)).toBe(
      undefined
    );
    expect(nativeInverseTrig('atan', '0.5', 1.5, 4)).toBeUndefined();
    expect(nativeInverseTrig('atan', '0.5', 64, 9)).toBeUndefined();
    expect(nativeInverseTrig('atan', 'NaN', 64, 4)).toBeUndefined();
    expect(nativeInverseTrig('atan', '0', 64, 4)).toBeUndefined();
    expect(nativeInverseTrig('atan', '1', 64, 4)).toBeUndefined();
    expect(nativeInverseTrig('atan', '-1', 64, 4)).toBeUndefined();
    expect(nativeInverseTrig('atan', '0.5', 20, 4)).toBeUndefined();
    expect(nativeInverseTrig('atan', '1'.repeat(2001), 64, 4)).toBeUndefined();
    expect(nativeInverseTrig('atan', '5e1001', 64, 4)).toBeUndefined();
    for (const name of ['asin', 'acos', 'atanh'] as const) {
      expect(nativeInverseTrig(name, '1', 128, 4)).toBeUndefined();
      expect(nativeInverseTrig(name, '-2.5', 128, 4)).toBeUndefined();
    }
    expect(nativeInverseTrig('atanh', '0.5', 64, 4)).toBeUndefined();
    expect(nativeInverseTrig('atanh', '0.5', 901, 4)).toBeUndefined();
  });
});

function mathjsCircularRef(
  name: NativeForwardCircularTrigName,
  x: string,
  precision: number,
  rounding: number
): string {
  const ctor = Reflect.get(mathjs, 'BigNumber');
  const clone = typeof ctor === 'function' ? Reflect.get(ctor, 'clone') : undefined;
  if (typeof clone !== 'function') throw new Error('mathjs.BigNumber.clone unavailable');
  const D: unknown = Reflect.apply(clone, ctor, [{ precision, rounding }]);
  if (typeof D !== 'function') throw new Error('mathjs.BigNumber.clone did not return constructor');
  const instance: unknown = Reflect.construct(D, [x]);
  if (typeof instance !== 'object' || instance === null) {
    throw new Error('mathjs BigNumber instance unavailable');
  }
  const fn = Reflect.get(instance, name);
  if (typeof fn !== 'function') throw new Error(`mathjs BigNumber.${name} unavailable`);
  return String(Reflect.apply(fn, instance, []));
}

function normalizeMathjsDecimal(text: string, precision: number, rounding: number): string {
  const ctor = Reflect.get(mathjs, 'BigNumber');
  const clone = typeof ctor === 'function' ? Reflect.get(ctor, 'clone') : undefined;
  if (typeof clone !== 'function') throw new Error('mathjs.BigNumber.clone unavailable');
  const D: unknown = Reflect.apply(clone, ctor, [{ precision, rounding }]);
  if (typeof D !== 'function') throw new Error('mathjs.BigNumber.clone did not return constructor');
  return String(Reflect.construct(D, [text]));
}

describe('nativeForwardCircularTrig kernel against Decimal digits (#2416)', () => {
  it('matches every rounding mode across precisions and random arguments', () => {
    let seed = 20261209;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const randomArg = () => {
      const sign = rand() < 0.5 ? '-' : '';
      const len = 1 + Math.floor(rand() * 24);
      let digits = String(1 + Math.floor(rand() * 9));
      for (let i = 1; i < len; i++) digits += String(Math.floor(rand() * 10));
      const exp = Math.floor(rand() * 12) - 5;
      return `${sign}${digits[0]}${digits.length > 1 ? '.' + digits.slice(1) : ''}e${exp}`;
    };

    const names: readonly NativeForwardCircularTrigName[] = ['sin', 'cos', 'tan'];
    let nativeHits = 0;
    for (const name of names) {
      for (const precision of [1, 7, 16, 20, 64, 150]) {
        for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
          for (let i = 0; i < 6; i++) {
            const x = randomArg();
            const digits = nativeForwardCircularTrig(name, x, precision, rounding);
            if (digits === undefined) continue;
            expect(
              normalizeMathjsDecimal(digits, precision, rounding),
              `${name}(${x}) @ ${precision}/${rounding}`
            ).toBe(mathjsCircularRef(name, x, precision, rounding));
            nativeHits++;
          }
        }
      }
    }
    expect(nativeHits).toBeGreaterThan(850);
  }, 120_000);

  it('declines inputs outside its proven domain', () => {
    expect(nativeForwardCircularTrig('sin', '0.5', 0, 4)).toBeUndefined();
    expect(
      nativeForwardCircularTrig('sin', '0.5', NATIVE_CIRCULAR_TRIG_MAX_PRECISION + 1, 4)
    ).toBeUndefined();
    expect(nativeForwardCircularTrig('cos', '0.5', 1.5, 4)).toBeUndefined();
    expect(nativeForwardCircularTrig('tan', '0.5', 64, 9)).toBeUndefined();
    expect(nativeForwardCircularTrig('sin', 'NaN', 64, 4)).toBeUndefined();
    expect(nativeForwardCircularTrig('sin', '0', 64, 4)).toBeUndefined();
    expect(nativeForwardCircularTrig('cos', '1'.repeat(2001), 64, 4)).toBeUndefined();
    expect(nativeForwardCircularTrig('tan', '5e1001', 64, 4)).toBeUndefined();
    expect(nativeForwardCircularTrig('sin', '1.5e950', 64, 4)).toBeUndefined();
  });

  it('matches pinned mathjs 15.3.0 through compat sin/cos/tan/cot/sec/csc with mixed precisions', () => {
    const compatHigh = create(all, { precision: 40 });
    const compatLow = create(all, { precision: 18 });
    const mathjsHigh = mathjs.create(mathjs.all, { precision: 40 });
    const mathjsLow = mathjs.create(mathjs.all, { precision: 18 });
    const inputs = ['0.5', '-1.234567890123456789', '12.345', '-0.0001234', '1e-12'];
    const fns = ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'] as const;

    for (const x of inputs) {
      const cArg = compatHigh.bignumber(x);
      const mArg = mathjsHigh.bignumber(x);
      for (const fn of fns) {
        const cSame = compatHigh[fn](cArg);
        const mSame = mathjsHigh[fn](mArg);
        expect(String(cSame), `${fn}(${x}) same precision`).toBe(String(mSame));

        const cMixed = compatLow[fn](cArg);
        const mMixed = mathjsLow[fn](mArg);
        expect(String(cMixed), `${fn}(${x}) mixed precision`).toBe(String(mMixed));
      }
    }
  });
});

function mathjsHyperbolicRef(
  name: NativeForwardHyperbolicTrigName,
  x: string,
  precision: number,
  rounding: number
): string {
  const ctor = Reflect.get(mathjs, 'BigNumber');
  const clone = typeof ctor === 'function' ? Reflect.get(ctor, 'clone') : undefined;
  if (typeof clone !== 'function') throw new Error('mathjs.BigNumber.clone unavailable');
  const D: unknown = Reflect.apply(clone, ctor, [{ precision, rounding }]);
  if (typeof D !== 'function') throw new Error('mathjs.BigNumber.clone did not return constructor');
  const instance: unknown = Reflect.construct(D, [x]);
  if (typeof instance !== 'object' || instance === null) {
    throw new Error('mathjs BigNumber instance unavailable');
  }
  const fn = Reflect.get(instance, name);
  if (typeof fn !== 'function') throw new Error(`mathjs BigNumber.${name} unavailable`);
  return String(Reflect.apply(fn, instance, []));
}

describe('nativeForwardHyperbolicTrig kernel against Decimal digits (#2416)', () => {
  it('matches every rounding mode across precisions and random arguments', () => {
    let seed = 20261210;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const randomArg = () => {
      const sign = rand() < 0.5 ? '-' : '';
      const len = 1 + Math.floor(rand() * 24);
      let digits = String(1 + Math.floor(rand() * 9));
      for (let i = 1; i < len; i++) digits += String(Math.floor(rand() * 10));
      const exp = Math.floor(rand() * 8) - 5;
      return `${sign}${digits[0]}${digits.length > 1 ? '.' + digits.slice(1) : ''}e${exp}`;
    };

    const names: readonly NativeForwardHyperbolicTrigName[] = ['sinh', 'cosh', 'tanh'];
    let nativeHits = 0;
    for (const name of names) {
      for (const precision of [1, 7, 16, 20, 64, 150]) {
        for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
          for (let i = 0; i < 6; i++) {
            const x = randomArg();
            const digits = nativeForwardHyperbolicTrig(name, x, precision, rounding);
            if (digits === undefined) continue;
            expect(
              normalizeMathjsDecimal(digits, precision, rounding),
              `${name}(${x}) @ ${precision}/${rounding}`
            ).toBe(mathjsHyperbolicRef(name, x, precision, rounding));
            nativeHits++;
          }
        }
      }
    }
    expect(nativeHits).toBeGreaterThan(700);
  }, 120_000);

  it('declines inputs outside its proven domain', () => {
    expect(nativeForwardHyperbolicTrig('sinh', '0.5', 0, 4)).toBeUndefined();
    expect(
      nativeForwardHyperbolicTrig('sinh', '0.5', NATIVE_HYPERBOLIC_TRIG_MAX_PRECISION + 1, 4)
    ).toBeUndefined();
    expect(nativeForwardHyperbolicTrig('cosh', '0.5', 1.5, 4)).toBeUndefined();
    expect(nativeForwardHyperbolicTrig('tanh', '0.5', 64, 9)).toBeUndefined();
    expect(nativeForwardHyperbolicTrig('sinh', 'NaN', 64, 4)).toBeUndefined();
    expect(nativeForwardHyperbolicTrig('sinh', '0', 64, 4)).toBeUndefined();
    expect(nativeForwardHyperbolicTrig('cosh', '1'.repeat(2001), 64, 4)).toBeUndefined();
    expect(nativeForwardHyperbolicTrig('tanh', '5e1001', 64, 4)).toBeUndefined();
    expect(nativeForwardHyperbolicTrig('sinh', '1e6', 64, 4)).toBeUndefined();
  });

  it('matches pinned mathjs 15.3.0 through compat sinh/cosh/tanh/coth/sech/csch with mixed precisions', () => {
    const compatHigh = create(all, { precision: 40 });
    const compatLow = create(all, { precision: 18 });
    const mathjsHigh = mathjs.create(mathjs.all, { precision: 40 });
    const mathjsLow = mathjs.create(mathjs.all, { precision: 18 });
    const inputs = ['0.5', '-1.234567890123456789', '12.345', '-0.0001234', '1e-12', '50'];
    const fns = ['sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch'] as const;

    for (const x of inputs) {
      const cArg = compatHigh.bignumber(x);
      const mArg = mathjsHigh.bignumber(x);
      for (const fn of fns) {
        const cSame = compatHigh[fn](cArg);
        const mSame = mathjsHigh[fn](mArg);
        expect(String(cSame), `${fn}(${x}) same precision`).toBe(String(mSame));

        const cMixed = compatLow[fn](cArg);
        const mMixed = mathjsLow[fn](mArg);
        expect(String(cMixed), `${fn}(${x}) mixed precision`).toBe(String(mMixed));
      }
    }
  });
});

function mathjsInverseRef(
  name: NativeInverseTrigName,
  x: string,
  precision: number,
  rounding: number
): string {
  const ctor = Reflect.get(mathjs, 'BigNumber');
  const clone = typeof ctor === 'function' ? Reflect.get(ctor, 'clone') : undefined;
  if (typeof clone !== 'function') throw new Error('mathjs.BigNumber.clone unavailable');
  const D: unknown = Reflect.apply(clone, ctor, [{ precision, rounding }]);
  if (typeof D !== 'function') throw new Error('mathjs.BigNumber.clone did not return constructor');
  const instance: unknown = Reflect.construct(D, [x]);
  if (typeof instance !== 'object' || instance === null) {
    throw new Error('mathjs BigNumber instance unavailable');
  }
  const fn = Reflect.get(instance, name);
  if (typeof fn !== 'function') throw new Error(`mathjs BigNumber.${name} unavailable`);
  return String(Reflect.apply(fn, instance, []));
}

describe('nativeInverseTrig asinh/acosh and reciprocal inverse trig (#2416)', () => {
  it('matches every rounding mode across precisions and random arguments for asinh and acosh', () => {
    let seed = 20261211;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const randomAsinhArg = () => {
      const sign = rand() < 0.5 ? '-' : '';
      const len = 1 + Math.floor(rand() * 24);
      let digits = String(1 + Math.floor(rand() * 9));
      for (let i = 1; i < len; i++) digits += String(Math.floor(rand() * 10));
      const exp = Math.floor(rand() * 14) - 6;
      return `${sign}${digits[0]}${digits.length > 1 ? '.' + digits.slice(1) : ''}e${exp}`;
    };
    const randomAcoshArg = () => {
      const len = 1 + Math.floor(rand() * 24);
      let digits = String(1 + Math.floor(rand() * 9));
      for (let i = 1; i < len; i++) digits += String(Math.floor(rand() * 10));
      const exp = Math.floor(rand() * 8);
      if (exp === 0) return `1.${digits}`;
      return `${digits[0]}${digits.length > 1 ? '.' + digits.slice(1) : ''}e${exp}`;
    };

    let nativeHits = 0;
    for (const precision of [1, 7, 16, 20, 64, 150]) {
      for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
        for (const x of ['1e-50', '-1e-50', '0.5', '-12.345', '1e20', '-1e20']) {
          const digits = nativeInverseTrig('asinh', x, precision, rounding);
          if (digits === undefined) continue;
          expect(
            normalizeMathjsDecimal(digits, precision, rounding),
            `asinh(${x}) @ ${precision}/${rounding}`
          ).toBe(mathjsInverseRef('asinh', x, precision, rounding));
          nativeHits++;
        }
        for (const x of ['1.000000000000000000000000000001', '1.5', '12.345', '1e20']) {
          const digits = nativeInverseTrig('acosh', x, precision, rounding);
          if (digits === undefined) continue;
          expect(
            normalizeMathjsDecimal(digits, precision, rounding),
            `acosh(${x}) @ ${precision}/${rounding}`
          ).toBe(mathjsInverseRef('acosh', x, precision, rounding));
          nativeHits++;
        }
        for (let i = 0; i < 5; i++) {
          const xa = randomAsinhArg();
          const da = nativeInverseTrig('asinh', xa, precision, rounding);
          if (da !== undefined) {
            expect(
              normalizeMathjsDecimal(da, precision, rounding),
              `asinh(${xa}) @ ${precision}/${rounding}`
            ).toBe(mathjsInverseRef('asinh', xa, precision, rounding));
            nativeHits++;
          }
          const xc = randomAcoshArg();
          const dc = nativeInverseTrig('acosh', xc, precision, rounding);
          if (dc !== undefined) {
            expect(
              normalizeMathjsDecimal(dc, precision, rounding),
              `acosh(${xc}) @ ${precision}/${rounding}`
            ).toBe(mathjsInverseRef('acosh', xc, precision, rounding));
            nativeHits++;
          }
        }
      }
    }
    expect(nativeHits).toBeGreaterThan(900);
  }, 120_000);

  it('declines asinh/acosh inputs outside the proven domain', () => {
    expect(nativeInverseTrig('asinh', '0.5', 901, 4)).toBeUndefined();
    expect(nativeInverseTrig('acosh', '1.5', 901, 4)).toBeUndefined();
    expect(nativeInverseTrig('acosh', '1', 64, 4)).toBeUndefined();
    expect(nativeInverseTrig('acosh', '0.5', 64, 4)).toBeUndefined();
    expect(nativeInverseTrig('acosh', '-2', 64, 4)).toBeUndefined();
  });

  it('matches pinned mathjs 15.3.0 through compat asinh/acosh/acot/asec/acsc/acoth/asech/acsch with mixed precisions', () => {
    const compatHigh = create(all, { precision: 40 });
    const compatLow = create(all, { precision: 18 });
    const mathjsHigh = mathjs.create(mathjs.all, { precision: 40 });
    const mathjsLow = mathjs.create(mathjs.all, { precision: 18 });
    const cases: ReadonlyArray<
      readonly ['asinh' | 'acosh' | 'acot' | 'asec' | 'acsc' | 'acoth' | 'asech' | 'acsch', string]
    > = [
      ['asinh', '0.5'],
      ['asinh', '-12.34567890123456789'],
      ['acosh', '1.5'],
      ['acosh', '12.34567890123456789'],
      ['acot', '0.5'],
      ['acot', '-3.14159265358979323846'],
      ['asec', '2.5'],
      ['asec', '-1.234567890123456789'],
      ['acsc', '2.5'],
      ['acsc', '-1.234567890123456789'],
      ['acoth', '2.5'],
      ['acoth', '-1.234567890123456789'],
      ['asech', '0.5'],
      ['asech', '0.1234567890123456789'],
      ['acsch', '0.5'],
      ['acsch', '-12.34567890123456789'],
    ];

    const callUnary = (instance: object, name: string, arg: unknown): string => {
      const fn = Reflect.get(instance, name);
      if (typeof fn !== 'function') throw new Error(`missing function ${name}`);
      return String(Reflect.apply(fn, instance, [arg]));
    };

    for (const [fn, x] of cases) {
      const cArg = compatHigh.bignumber(x);
      const mArg = mathjsHigh.bignumber(x);
      expect(callUnary(compatHigh, fn, cArg), `${fn}(${x}) same precision`).toBe(
        callUnary(mathjsHigh, fn, mArg)
      );
      expect(callUnary(compatLow, fn, cArg), `${fn}(${x}) mixed precision`).toBe(
        callUnary(mathjsLow, fn, mArg)
      );
    }
  });
});
