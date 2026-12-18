import { expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '@danielsimonjr/mathts-compat';

it('keeps the immediate immutable prototype through construction and revival', () => {
  for (const api of [mathjs, compat]) {
    const C = Reflect.get(api, 'ImmutableDenseMatrix');
    const matrix = new C([[1]], 'number');
    class Sub extends C {
      #value = 3;
      readValue() {
        return this.#value;
      }
    }
    const derived = Reflect.construct(Sub, [[[1]], 'number']) as Sub;
    expect(Object.getPrototypeOf(matrix)).toBe(C.prototype);
    expect(Object.getPrototypeOf(matrix.clone())).toBe(C.prototype);
    expect(Object.getPrototypeOf(C.fromJSON(matrix.toJSON()))).toBe(C.prototype);
    expect(Object.getPrototypeOf(derived)).toBe(Sub.prototype);
    expect(derived.readValue()).toBe(3);
    expect(derived.toArray()).toEqual([[1]]);
  }
});
