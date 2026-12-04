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
