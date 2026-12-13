import { expect, it } from 'vitest';
import { Complex as NativeComplex } from '@danielsimonjr/mathts-core';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { reviver as nativeReviver } from '@danielsimonjr/mathts-functions';
import { all, complex, complexDependencies, Complex, create, reviver } from '../../src/index.js';

it('keeps the Complex JSON tag with its constructor, including nested and revived values', () => {
  const savedKey = getJsonTypeKey();
  setJsonTypeKey('mathts');
  try {
    const math = create(all);
    const selected = create({ complexDependencies });
    const expected = { mathjs: 'Complex', re: 3, im: 4 };
    const native = new NativeComplex(3, 4);
    for (const value of [
      new Complex(3, 4),
      Complex(3, 4),
      Complex.parse('3+4i'),
      Complex.fromNumber(3).add(complex(0, 4)),
      Complex.fromJSON(expected),
      Complex.fromPolar(5, 0),
      complex(3, 4),
      complex(native),
      new math.Complex(3, 4),
      math.complex(3, 4),
      selected.complex(3, 4),
      complex(3, 4).clone(),
    ]) {
      expect(value.toJSON()).toEqual({ mathjs: 'Complex', re: value.re, im: value.im });
    }
    for (const name of ['ZERO', 'ONE', 'I', 'PI', 'E', 'INFINITY', 'NAN'] as const) {
      expect(Complex[name].toJSON()).toEqual({
        mathjs: 'Complex',
        re: NativeComplex[name].re,
        im: NativeComplex[name].im,
      });
      expect(NativeComplex[name].toJSON()).toHaveProperty('mathts', 'Complex');
    }
    for (const key of ['mathts', 'mathjs']) {
      const text = JSON.stringify({ values: [{ [key]: 'Complex', re: 3, im: 4 }] });
      for (const revive of [reviver, math.reviver]) {
        const revived = JSON.parse(text, revive);
        expect(revived.values[0].toJSON()).toEqual(expected);
        expect(JSON.parse(JSON.stringify(revived))).toEqual({ values: [expected] });
      }
      expect(JSON.parse(text, nativeReviver).values[0].toJSON()).toEqual(native.toJSON());
    }
    expect(JSON.parse(JSON.stringify([complex(3, 4), native]))).toEqual([
      expected,
      { mathts: 'Complex', re: 3, im: 4 },
    ]);
  } finally {
    setJsonTypeKey(savedKey);
  }
});
