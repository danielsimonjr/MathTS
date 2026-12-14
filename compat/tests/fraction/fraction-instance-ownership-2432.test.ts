import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('shares the MathJS Fraction constructor across configurations and round trips', () => {
  function check(named: object, api: object): void {
    const Fraction = Reflect.get(api, 'Fraction') as typeof mathjs.Fraction;
    const fraction = Reflect.get(api, 'fraction') as typeof mathjs.fraction;
    const original = new Fraction(1, 2);
    const revived = JSON.parse(JSON.stringify(original), Reflect.get(api, 'reviver'));
    expect(Fraction === Reflect.get(named, 'Fraction')).toBe(true);
    for (const value of [original, fraction('1/2'), revived]) {
      expect(value.constructor === Fraction).toBe(true);
      expect(Object.getPrototypeOf(value) === Fraction.prototype).toBe(true);
    }
    expect(() => Reflect.construct(Fraction, [true])).toThrow('Invalid argument');
  }

  check(mathjs, mathjs.create(mathjs.all, { number: 'BigNumber' }));
  check(compat, compat.default);
  check(compat, compat.create(compat.all, { number: 'BigNumber' }));
  check(compat, compat.create(compat.all, { number: 'Fraction' }));
});

it('matches MathJS Fraction JSON method descriptors and signed round trips', () => {
  function snapshot(Fraction: typeof mathjs.Fraction) {
    const value = new Fraction(-2, 3);
    const toJSON = Reflect.get(Fraction.prototype, 'toJSON');
    const fromJSON = Reflect.get(Fraction, 'fromJSON');
    const json = toJSON.call(value);
    const revived = fromJSON.call(Fraction, json);
    const methods = [toJSON, fromJSON].map((method) => ({
      keys: Reflect.ownKeys(method),
      name: Object.getOwnPropertyDescriptor(method, 'name'),
      length: Object.getOwnPropertyDescriptor(method, 'length'),
    }));
    return { methods, json, text: revived.toFraction(), owned: revived.constructor === Fraction };
  }

  const expected = snapshot(mathjs.Fraction);
  for (const api of [compat, compat.default, compat.create(compat.all)]) {
    expect(snapshot(Reflect.get(api, 'Fraction'))).toEqual(expected);
  }
});
