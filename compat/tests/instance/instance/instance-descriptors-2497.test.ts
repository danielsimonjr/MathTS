import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import compatDefault, { addDependencies, all, create } from '../../../src/index.js';

interface DescriptorShape {
  kind: 'accessor' | 'data';
  get: boolean;
  set: boolean;
  writable: boolean;
  enumerable: boolean;
  configurable: boolean;
}

function descriptorShape(descriptor: PropertyDescriptor | undefined): DescriptorShape | undefined {
  if (!descriptor) return undefined;
  const isAccessor = 'get' in descriptor || 'set' in descriptor;
  return {
    kind: isAccessor ? 'accessor' : 'data',
    get: typeof descriptor.get === 'function',
    set: typeof descriptor.set === 'function',
    writable: Boolean(descriptor.writable),
    enumerable: Boolean(descriptor.enumerable),
    configurable: Boolean(descriptor.configurable),
  };
}

function collectDescriptorMismatches(
  reference: object,
  candidate: object,
  keys: readonly string[] = Object.getOwnPropertyNames(reference)
): Array<{
  key: string;
  reference: DescriptorShape | undefined;
  candidate: DescriptorShape | undefined;
}> {
  const mismatches: Array<{
    key: string;
    reference: DescriptorShape | undefined;
    candidate: DescriptorShape | undefined;
  }> = [];
  for (const key of keys) {
    const refShape = descriptorShape(Object.getOwnPropertyDescriptor(reference, key));
    const candShape = descriptorShape(Object.getOwnPropertyDescriptor(candidate, key));
    if (JSON.stringify(refShape) !== JSON.stringify(candShape)) {
      mismatches.push({ key, reference: refShape, candidate: candShape });
    }
  }
  return mismatches;
}

describe('configured instance own-property descriptors (#2497)', () => {
  it('matches pinned MathJS 15.3.0 descriptors for all 55 data properties and 72 constant/literal/physical-constant accessors on create(all)', () => {
    const reference = mathjs.create(mathjs.all);
    const candidate = create(all);

    const allKeys = Object.getOwnPropertyNames(reference);
    expect(Object.getOwnPropertyNames(candidate).length).toBe(allKeys.length);

    // All 55 data properties in MathJS (43 is* type checks + 12 core methods/errors).
    const dataKeys = allKeys.filter(
      (key) => descriptorShape(Object.getOwnPropertyDescriptor(reference, key))?.kind === 'data'
    );
    expect(dataKeys.length).toBe(55);
    expect(collectDescriptorMismatches(reference, candidate, dataKeys)).toEqual([]);

    // Non-function constants, literals, physical constants, and stable accessors.
    const constantAndAccessorKeys = allKeys.filter((key) => {
      const refDesc = Object.getOwnPropertyDescriptor(reference, key);
      if (!refDesc || !('get' in refDesc)) return false;
      return (
        typeof Reflect.get(reference, key) !== 'function' ||
        key === 'sort' ||
        key === 'compareNatural'
      );
    });
    expect(collectDescriptorMismatches(reference, candidate, constantAndAccessorKeys)).toEqual([]);

    // Repeated reads preserve identity and descriptors.
    for (const key of [...dataKeys, ...constantAndAccessorKeys]) {
      const refFirst = Reflect.get(reference, key);
      const refSecond = Reflect.get(reference, key);
      const candFirst = Reflect.get(candidate, key);
      const candSecond = Reflect.get(candidate, key);
      expect(Object.is(candFirst, candSecond)).toBe(Object.is(refFirst, refSecond));
    }

    expect(collectDescriptorMismatches(reference, candidate, dataKeys)).toEqual([]);
    expect(collectDescriptorMismatches(reference, candidate, constantAndAccessorKeys)).toEqual([]);
  });

  it('matches pinned MathJS 15.3.0 descriptors for every own key on create(all) before and after first access', () => {
    const reference = mathjs.create(mathjs.all);
    const candidate = create(all);

    const allKeys = Object.getOwnPropertyNames(reference);
    expect(Object.getOwnPropertyNames(candidate).length).toBe(allKeys.length);
    expect(collectDescriptorMismatches(reference, candidate, allKeys)).toEqual([]);

    for (const key of allKeys) {
      const refFirst = Reflect.get(reference, key);
      const refSecond = Reflect.get(reference, key);
      const candFirst = Reflect.get(candidate, key);
      const candSecond = Reflect.get(candidate, key);
      expect(Object.is(candFirst, candSecond)).toBe(Object.is(refFirst, refSecond));
    }

    expect(collectDescriptorMismatches(reference, candidate, allKeys)).toEqual([]);
  });

  it('matches pinned MathJS 15.3.0 own-property descriptors on selected factory instances', () => {
    const reference = mathjs.create({ addDependencies: mathjs.addDependencies });
    const candidate = create({ addDependencies });

    expect(Object.getOwnPropertyNames(candidate).length).toBe(
      Object.getOwnPropertyNames(reference).length
    );
    expect(collectDescriptorMismatches(reference, candidate)).toEqual([]);

    for (const key of Object.getOwnPropertyNames(reference)) {
      void Reflect.get(reference, key);
      void Reflect.get(candidate, key);
    }

    expect(collectDescriptorMismatches(reference, candidate)).toEqual([]);
  });

  it('matches pinned MathJS 15.3.0 data and constant descriptors on the default export', () => {
    const reference = mathjs.create(mathjs.all);
    const dataKeys = Object.getOwnPropertyNames(reference).filter(
      (key) => descriptorShape(Object.getOwnPropertyDescriptor(reference, key))?.kind === 'data'
    );
    expect(collectDescriptorMismatches(reference, compatDefault, dataKeys)).toEqual([]);
    expect(descriptorShape(Object.getOwnPropertyDescriptor(compatDefault, 'speedOfLight'))).toEqual(
      descriptorShape(Object.getOwnPropertyDescriptor(reference, 'speedOfLight'))
    );
    expect(descriptorShape(Object.getOwnPropertyDescriptor(compatDefault, 'PI'))).toEqual(
      descriptorShape(Object.getOwnPropertyDescriptor(reference, 'PI'))
    );
  });

  it('preserves constant accessor and data property semantics across assignment, config, and prototype inheritance', () => {
    const reference = mathjs.create(mathjs.all);
    const candidate = create(all);

    const customValue = 42;
    Reflect.set(reference, 'speedOfLight', customValue);
    Reflect.set(candidate, 'speedOfLight', customValue);
    expect(Reflect.get(candidate, 'speedOfLight')).toBe(customValue);
    expect(descriptorShape(Object.getOwnPropertyDescriptor(candidate, 'speedOfLight'))).toEqual(
      descriptorShape(Object.getOwnPropertyDescriptor(reference, 'speedOfLight'))
    );

    reference.config({ number: 'BigNumber', precision: 32 });
    candidate.config({ number: 'BigNumber', precision: 32 });
    expect(descriptorShape(Object.getOwnPropertyDescriptor(candidate, 'PI'))).toEqual(
      descriptorShape(Object.getOwnPropertyDescriptor(reference, 'PI'))
    );
    expect(descriptorShape(Object.getOwnPropertyDescriptor(candidate, 'isNumber'))).toEqual(
      descriptorShape(Object.getOwnPropertyDescriptor(reference, 'isNumber'))
    );

    const child: object = Object.create(candidate);
    Reflect.set(child, 'speedOfLight', 99);
    expect(Object.hasOwn(child, 'speedOfLight')).toBe(true);
    expect(Reflect.get(child, 'speedOfLight')).toBe(99);
    expect(candidate.speedOfLight).not.toBe(99);

    const customAdd = () => 123;
    Reflect.set(child, 'add', customAdd);
    expect(Object.hasOwn(child, 'add')).toBe(true);
    expect(Reflect.get(child, 'add')).toBe(customAdd);
    expect(candidate.add(1, 2)).toBe(3);

    const frozen = Object.freeze(create(all));
    expect(() => {
      Reflect.set(frozen, 'speedOfLight', 1);
    }).toThrow(TypeError);
    expect(() => {
      Reflect.set(frozen, 'add', customAdd);
    }).toThrow(TypeError);
  });
});
