import { Range as NativeRange } from '@danielsimonjr/mathts-core';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches the MathJS Range prototype and result ownership in each scope', () => {
  const inspect = (api: object) => {
    const Range = Reflect.get(api, 'Range') as typeof NativeRange;
    const reviver = Reflect.get(api, 'reviver');
    const value = new Range(1, 5, 2);
    const clone = value.clone();
    const revived = JSON.parse(JSON.stringify(value), reviver);
    class DerivedRange extends Range {}
    const derived = new DerivedRange(1, 5, 2);
    expect(() => Reflect.apply(Range, undefined, [])).toThrow(SyntaxError);
    expect(derived).toBeInstanceOf(Range);
    expect(derived.constructor).toBe(DerivedRange);
    return {
      ownsConstructor: value.constructor === Range,
      ownsPrototype: Object.getPrototypeOf(value) === Range.prototype,
      ownerAfterClone: clone.constructor === Range,
      ownerAfterRevive: revived.constructor === Range,
      own: Object.keys(value),
      prototype: Object.keys(Range.prototype),
      values: clone.toArray(),
      json: JSON.stringify(value),
    };
  };
  expect(inspect(compat)).toEqual(inspect(mathjs));
  expect(inspect(compat.default)).toEqual(inspect(mathjs));
  for (const config of [{}, { number: 'BigNumber' }]) {
    expect(inspect(Reflect.apply(compat.create, compat, [compat.all, config]) as object)).toEqual(
      inspect(Reflect.apply(mathjs.create, mathjs, [mathjs.all, config]) as object)
    );
  }
});

it('keeps the native range cache and native constructor isolated', () => {
  const value = new compat.Range(1, 5, 2);
  expect(value.valueOf()).toEqual([1, 3]);
  value.end = 7;
  expect(value.valueOf()).toEqual([1, 3, 5]);
  expect(Object.keys(value)).toEqual(['start', 'end', 'step']);
  const native = new NativeRange(1, 5, 2);
  expect(native.constructor).toBe(NativeRange);
  expect(Object.keys(native)).toContain('_cache');
});

it('uses distinct Range owners while preserving cross-instance recognition', () => {
  for (const api of [compat, mathjs]) {
    const left = Reflect.apply(api.create, api, [api.all, { number: 'BigNumber' }]) as object;
    const right = Reflect.apply(api.create, api, [api.all]) as object;
    const LeftRange = Reflect.get(left, 'Range') as typeof NativeRange;
    const RightRange = Reflect.get(right, 'Range') as typeof NativeRange;
    const foreign = new LeftRange(1, 5, 2);
    expect(LeftRange).not.toBe(RightRange);
    expect(LeftRange.prototype).not.toBe(RightRange.prototype);
    expect(foreign).not.toBeInstanceOf(RightRange);
    expect(Reflect.get(right, 'isRange')(foreign)).toBe(true);
    const revived = JSON.parse(JSON.stringify(foreign), Reflect.get(right, 'reviver'));
    for (const value of [
      revived,
      RightRange.parse('1:2:5'),
      RightRange.fromJSON(foreign.toJSON()),
    ]) {
      expect(Object.getPrototypeOf(value)).toBe(RightRange.prototype);
      expect(value.constructor).toBe(RightRange);
    }
  }
});
