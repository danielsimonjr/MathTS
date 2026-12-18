import * as compat from '@danielsimonjr/mathts-compat';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const NativeIndex = factory_compatBridge.constructors.Index;

it('matches the MathJS Index prototype and result ownership in each scope', () => {
  const inspect = (api: object) => {
    const Index = Reflect.get(api, 'Index') as typeof NativeIndex;
    const index = Reflect.get(api, 'index');
    const reviver = Reflect.get(api, 'reviver');
    const direct = new Index([1, 3]);
    class DerivedIndex extends Index {}
    const derived = new DerivedIndex([1, 3]);
    expect(derived).toBeInstanceOf(Index);
    expect(derived.constructor).toBe(DerivedIndex);
    expect(() => Reflect.apply(Index, undefined, [])).toThrow(SyntaxError);
    const shapes = [
      direct,
      index([1, 3]),
      direct.clone(),
      JSON.parse(JSON.stringify(direct), reviver),
    ];
    return {
      prototype: Object.keys(Index.prototype),
      shapes: shapes.map((value) => ({
        owner: value.constructor === Index,
        prototype: Object.getPrototypeOf(value) === Index.prototype,
        keys: Object.keys(value),
        size: value.size(),
        dimensions: value.toArray(),
        json: JSON.stringify(value),
      })),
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

it('keeps the native Index constructor and own markers isolated', () => {
  const native = new NativeIndex([1, 3]);
  expect(native.constructor).toBe(NativeIndex);
  expect(Object.keys(native)).toContain('type');
  expect(Object.keys(native)).toContain('isIndex');
  expect(native.toArray()).toEqual([[1, 3]]);
});

it('binds index and revival to the receiving scope and retains foreign range dimensions', () => {
  for (const api of [compat, mathjs]) {
    const left = Reflect.apply(api.create, api, [api.all, { number: 'BigNumber' }]) as object;
    const right = Reflect.apply(api.create, api, [api.all]) as object;
    const LeftIndex = Reflect.get(left, 'Index') as typeof NativeIndex;
    const RightIndex = Reflect.get(right, 'Index') as typeof NativeIndex;
    const foreignRange = Reflect.construct(Reflect.get(left, 'Range'), [1, 5, 2]);
    const foreign = new LeftIndex(foreignRange);
    const asBigNumber = Reflect.get(left, 'bignumber')(3.25);
    const numeric = Reflect.get(left, 'index')(asBigNumber);
    expect(numeric.constructor).toBe(LeftIndex);
    expect(numeric.toArray()).toEqual([3.25]);
    expect(LeftIndex).not.toBe(RightIndex);
    expect(LeftIndex.prototype).not.toBe(RightIndex.prototype);
    expect(foreign).not.toBeInstanceOf(RightIndex);
    expect(Reflect.get(right, 'isIndex')(foreign)).toBe(true);
    const local = Reflect.get(right, 'index')(foreignRange);
    const revived = JSON.parse(JSON.stringify(foreign), Reflect.get(right, 'reviver'));
    expect(local.dimension(0)).toBe(foreignRange);
    expect(Object.getPrototypeOf(revived.dimension(0))).toBe(Reflect.get(right, 'Range').prototype);
    for (const value of [local, revived, RightIndex.fromJSON(foreign.toJSON())]) {
      expect(Object.getPrototypeOf(value)).toBe(RightIndex.prototype);
      expect(value.constructor).toBe(RightIndex);
    }
  }
});
