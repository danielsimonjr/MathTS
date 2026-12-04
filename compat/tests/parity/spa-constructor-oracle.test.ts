import * as compat from '@danielsimonjr/mathts-compat';
import * as native from '@danielsimonjr/mathts-functions';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function descriptors(object: object) {
  return Object.entries(Object.getOwnPropertyDescriptors(object)).map(
    ([key, { value, writable, enumerable, configurable }]) => [
      key,
      typeof value === 'function' ? value.length : value,
      writable,
      enumerable,
      configurable,
    ]
  );
}

it('matches MathJS Spa constructor and nested heap reflection and serialization', () => {
  for (const [actual, oracle] of [
    [compat, mathjs],
    [compat.default, mathjs.create(mathjs.all)],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    const inspect = (api: typeof actual | typeof oracle) => {
      const Spa = Reflect.get(api, 'Spa') as typeof native.Spa;
      const Heap = Reflect.get(api, 'FibonacciHeap') as typeof native.FibonacciHeap;
      const spa = Reflect.construct(Spa, [3]) as InstanceType<typeof native.Spa>;
      const heap = spa._heap;
      const prototype = Object.getPrototypeOf(spa);
      const heapPrototype = Object.getPrototypeOf(heap);
      return {
        own: Reflect.ownKeys(spa),
        methods: descriptors(prototype),
        constructorMatches: spa.constructor === Spa,
        heapOwn: Reflect.ownKeys(heap),
        heapType: Object.getOwnPropertyDescriptor(heapPrototype, 'type'),
        heapMarker: Object.getOwnPropertyDescriptor(heapPrototype, 'isFibonacciHeap'),
        heapOwnsPrototype: heapPrototype === Heap.prototype,
        heapOwnsConstructor: heap.constructor === Heap,
        heapInstance: heap instanceof Heap,
        json: JSON.stringify(spa),
      };
    };
    expect(inspect(actual)).toEqual(inspect(oracle));
  }
});

it('matches MathJS FibonacciHeap reflection and preserves subclasses', () => {
  const inspect = (Heap: typeof native.FibonacciHeap) => {
    const heap = new Heap();
    class DerivedHeap extends Heap {}
    const derived = new DerivedHeap();
    return {
      name: Heap.name,
      length: Heap.length,
      writablePrototype: Object.getOwnPropertyDescriptor(Heap, 'prototype')?.writable,
      prototype: descriptors(Heap.prototype),
      constructor: heap.constructor === Heap,
      ownsPrototype: Object.getPrototypeOf(heap) === Heap.prototype,
      own: Reflect.ownKeys(heap),
      derived: derived instanceof Heap && derived.constructor === DerivedHeap,
    };
  };
  for (const [actual, expected] of [
    [compat, mathjs],
    [compat.default, mathjs.create(mathjs.all)],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    expect(inspect(Reflect.get(actual, 'FibonacciHeap'))).toEqual(
      inspect(Reflect.get(expected, 'FibonacciHeap'))
    );
  }
  expect(new compat.FibonacciHeap()).toBeInstanceOf(native.FibonacciHeap);
});

it('keeps the native sparse accumulator and heap operations', () => {
  const run = (Spa: typeof native.Spa) => {
    const spa = new Spa();
    spa.set(2, 5);
    spa.accumulate(1, 7);
    spa.accumulate(2, 2);
    spa.set(0, 0);
    spa.swap(2, 3);
    const entries: unknown[] = [];
    spa.forEach(0, 3, (index: number, value: unknown) => entries.push([index, value]));
    return [entries, spa.get(2), spa.get(3), spa._heap.size()];
  };
  const OracleSpa = Reflect.get(mathjs, 'Spa') as typeof native.Spa;
  expect(run(compat.Spa)).toEqual(run(OracleSpa));
  expect(run(native.Spa)).toEqual(run(OracleSpa));

  const plain = new native.Spa();
  expect(Reflect.ownKeys(plain)).toEqual(['type', 'isSpa', '_values', '_heap']);
  expect(JSON.parse(JSON.stringify(plain))._heap).toMatchObject({
    type: 'FibonacciHeap',
    isFibonacciHeap: true,
  });
});
