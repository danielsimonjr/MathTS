/** #1869 — compat-owned Unit JSON keeps the MathJS tag without changing native Unit. */
import { afterEach, describe, expect, it } from 'vitest';
import { Unit as NativeUnit } from '@danielsimonjr/mathts-core';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { all, create } from '../../src/index.js';

describe('#1869 compat Unit JSON ownership', () => {
  const previousKey = getJsonTypeKey();

  afterEach(() => setJsonTypeKey(previousKey));

  it('tags instance Units as mathjs while native Units follow the native key', () => {
    setJsonTypeKey('mathts');
    const math = create(all);
    const compatUnit = math.unit(2, 'cm');
    const nativeUnit = new NativeUnit(2, 'cm');

    expect(compatUnit.toJSON()).toEqual({
      mathjs: 'Unit',
      value: 2,
      unit: 'cm',
      fixPrefix: false,
      skipSimp: true,
    });
    expect(nativeUnit.toJSON()).toHaveProperty('mathts', 'Unit');
    expect(nativeUnit.toJSON()).not.toHaveProperty('mathjs');
  });

  it('keeps the compat tag through native clone and fromJSON paths', () => {
    setJsonTypeKey('mathts');
    const math = create(all);
    const original = math.unit(2, 'cm');
    const clone = original.clone();
    const restored = math.Unit.fromJSON({
      mathts: 'Unit',
      value: 2,
      unit: 'cm',
      fixPrefix: false,
      skipSimp: true,
    });

    expect(clone.toJSON()).toHaveProperty('mathjs', 'Unit');
    expect(restored.toJSON()).toHaveProperty('mathjs', 'Unit');
    expect(clone.toString()).toBe(original.toString());
    expect(restored.toString()).toBe(original.toString());
  });
});
