import * as compat from '@danielsimonjr/mathts-compat';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const NativeIndex = factory_compatBridge.constructors.Index;

it('matches the named MathJS Index prototype and result ownership', () => {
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
});

it('keeps the native Index constructor and own markers isolated', () => {
  const native = new NativeIndex([1, 3]);
  expect(native.constructor).toBe(NativeIndex);
  expect(Object.keys(native)).toContain('type');
  expect(Object.keys(native)).toContain('isIndex');
  expect(native.toArray()).toEqual([[1, 3]]);
});
