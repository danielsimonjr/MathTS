import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import compatDefault, { addDependencies, all, create } from '../../src/index.js';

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
  candidate: object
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
  for (const key of Object.getOwnPropertyNames(reference)) {
    const refShape = descriptorShape(Object.getOwnPropertyDescriptor(reference, key));
    const candShape = descriptorShape(Object.getOwnPropertyDescriptor(candidate, key));
    if (JSON.stringify(refShape) !== JSON.stringify(candShape)) {
      mismatches.push({ key, reference: refShape, candidate: candShape });
    }
  }
  return mismatches;
}

describe('configured instance own-property descriptors (#2497)', () => {
  it('matches pinned MathJS 15.3.0 own-property descriptors on create(all) before and after access', () => {
    const reference = mathjs.create(mathjs.all);
    const candidate = create(all);

    expect(Object.getOwnPropertyNames(candidate).length).toBe(
      Object.getOwnPropertyNames(reference).length
    );
    expect(collectDescriptorMismatches(reference, candidate)).toEqual([]);

    for (const key of Object.getOwnPropertyNames(reference)) {
      const refFirst = Reflect.get(reference, key);
      const refSecond = Reflect.get(reference, key);
      const candFirst = Reflect.get(candidate, key);
      const candSecond = Reflect.get(candidate, key);
      expect(Object.is(candFirst, candSecond)).toBe(Object.is(refFirst, refSecond));
    }

    expect(collectDescriptorMismatches(reference, candidate)).toEqual([]);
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

  it('matches pinned MathJS 15.3.0 own-property descriptors on the default export', () => {
    const reference = mathjs.create(mathjs.all);

    expect(collectDescriptorMismatches(reference, compatDefault)).toEqual([]);

    for (const key of Object.getOwnPropertyNames(reference)) {
      void Reflect.get(reference, key);
      void Reflect.get(compatDefault, key);
    }

    expect(collectDescriptorMismatches(reference, compatDefault)).toEqual([]);
  });

  it('preserves accessor descriptors across assignment, undefined, import, and config updates', () => {
    const reference = mathjs.create(mathjs.all);
    const candidate = create(all);

    const customAdd = (): number => 42;
    Reflect.set(reference, 'add', customAdd);
    Reflect.set(candidate, 'add', customAdd);
    expect(Reflect.get(candidate, 'add')).toBe(customAdd);
    expect(descriptorShape(Object.getOwnPropertyDescriptor(candidate, 'add'))).toEqual(
      descriptorShape(Object.getOwnPropertyDescriptor(reference, 'add'))
    );

    Reflect.set(reference, 'add', undefined);
    Reflect.set(candidate, 'add', undefined);
    expect(Reflect.get(candidate, 'add')).toBeUndefined();
    expect(descriptorShape(Object.getOwnPropertyDescriptor(candidate, 'add'))).toEqual(
      descriptorShape(Object.getOwnPropertyDescriptor(reference, 'add'))
    );

    reference.config({ number: 'BigNumber', precision: 32 });
    candidate.config({ number: 'BigNumber', precision: 32 });
    expect(descriptorShape(Object.getOwnPropertyDescriptor(candidate, 'pi'))).toEqual(
      descriptorShape(Object.getOwnPropertyDescriptor(reference, 'pi'))
    );
    expect(descriptorShape(Object.getOwnPropertyDescriptor(candidate, 'isNumber'))).toEqual(
      descriptorShape(Object.getOwnPropertyDescriptor(reference, 'isNumber'))
    );

    const child: object = Object.create(candidate);
    Reflect.set(child, 'sin', customAdd);
    expect(Object.hasOwn(child, 'sin')).toBe(true);
    expect(Reflect.get(child, 'sin')).toBe(customAdd);
    expect(candidate.sin).not.toBe(customAdd);

    const frozen = Object.freeze(create(all));
    expect(() => {
      Reflect.set(frozen, 'cos', customAdd);
    }).toThrow(TypeError);
  });
});
