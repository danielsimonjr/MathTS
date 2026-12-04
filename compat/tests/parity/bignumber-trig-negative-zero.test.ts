import * as compat from '@danielsimonjr/mathts-compat';
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

const methods = [
  'sin',
  'sine',
  'tan',
  'tangent',
  'asin',
  'inverseSine',
  'atan',
  'inverseTangent',
  'sinh',
  'hyperbolicSine',
  'tanh',
  'hyperbolicTangent',
  'asinh',
  'inverseHyperbolicSine',
  'atanh',
  'inverseHyperbolicTangent',
] as const;

it.each([1, 64, 1050])(
  'preserves the sign and owner of direct trig zero results at %d digits',
  (precision) => {
    const actual = compat.BigNumber.clone({ precision });
    const reference = (Reflect.get(oracle, 'BigNumber') as typeof compat.BigNumber).clone({
      precision,
    });
    for (const sign of ['0', '-0']) {
      const receiver = new actual(sign);
      const expected = new reference(sign);
      for (const method of methods) {
        const result = receiver[method]();
        const referenceResult = expected[method]();
        expect(result.constructor, method).toBe(actual);
        expect(result, method).not.toBe(receiver);
        expect(result.valueOf(), method).toBe(referenceResult.valueOf());
      }
    }
    expect(new NativeBigNumber('-0').sin().isNegative()).toBe(false);
  }
);
