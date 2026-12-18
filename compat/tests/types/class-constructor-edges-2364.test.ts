import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import { Help as NativeHelp } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import * as mathjs from 'mathjs';

const surfaces = [
  [compat, mathjs],
  [compat.create(compat.all), mathjs.create(mathjs.all)],
] as const;

function observe(run: () => unknown) {
  try {
    return run();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message };
  }
}

it('serializes Help documentation through the named and instance owners', () => {
  for (const [actual, expected] of surfaces) {
    for (const doc of [
      { name: 'sample' },
      { name: 'sample', examples: ['2 + 3'] },
      42,
      'sample',
      true,
    ]) {
      const serialize = (s: typeof actual | typeof expected) =>
        JSON.stringify(Reflect.construct(Reflect.get(s, 'Help'), [doc]));
      expect(observe(() => serialize(actual))).toEqual(observe(() => serialize(expected)));
    }
  }
  expect(JSON.parse(JSON.stringify(new NativeHelp({ name: 'sample' })))).toEqual({
    name: 'sample',
    mathts: 'Help',
  });
});

it('keeps compatibility heap markers readable and its storage enumerable', () => {
  for (const [actual, expected] of surfaces) {
    const inspect = (s: typeof actual | typeof expected) => {
      const Heap = Reflect.get(s, 'FibonacciHeap');
      const h = new Heap();
      const empty = JSON.parse(JSON.stringify(h));
      h.insert(2, 'second');
      h.insert(1, 'first');
      return [
        empty,
        Object.keys(h),
        h.type,
        h.isFibonacciHeap,
        h instanceof Heap,
        h.extractMinimum().value,
        h.size(),
      ];
    };
    expect(inspect(actual)).toEqual(inspect(expected));
  }
  const heap = new factory_compatBridge.constructors.FibonacciHeap();
  expect(Object.keys(heap)).toContain('isFibonacciHeap');
});

it('handles one numeric SparseMatrix argument without disturbing dimension constructors', () => {
  for (const [actual, expected] of surfaces) {
    for (const n of [42, -3, Infinity, 0, -0, NaN]) {
      const serialize = (s: typeof actual | typeof expected) =>
        JSON.parse(JSON.stringify(Reflect.construct(Reflect.get(s, 'SparseMatrix'), [n])));
      expect(observe(() => serialize(actual))).toEqual(observe(() => serialize(expected)));
    }
  }
  expect(new compat.SparseMatrix(2, 3, [4], [1], [0, 1, 1]).toArray()).toEqual([
    [0, 4, 0],
    [0, 0, 0],
  ]);
});
