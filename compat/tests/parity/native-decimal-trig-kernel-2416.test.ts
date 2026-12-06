import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import {
  NATIVE_INVERSE_TRIG_MAX_PRECISION,
  nativeInverseTrig,
  type NativeInverseTrigName,
} from '../../src/native-decimal-trig.js';

// Direct checks of the native inverse-trig kernel (#2416) against the Decimal methods of the
// pinned mathjs BigNumber. A native result must equal Decimal's digits exactly; `undefined`
// means the caller keeps the Decimal path.
const MathjsBigNumber = Reflect.get(mathjs, 'BigNumber') as {
  clone(settings: object): new (value: string) => {
    atan(): { toString(): string };
    asin(): { toString(): string };
    acos(): { toString(): string };
    atanh(): { toString(): string };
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
