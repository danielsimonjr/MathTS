import { requireMembers } from '../../helpers/runtime-surface.js';
import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as native from '@danielsimonjr/mathts-functions';
import * as mathjs from 'mathjs';

it.each(['identity', 'ones', 'zeros'] as const)(
  'matches the named and instance %s constructor against MathJS',
  (name) => {
    const instance = compat.create(compat.all);
    const oracle = mathjs[name] as (...args: unknown[]) => unknown;
    const local = instance[name] as (...args: unknown[]) => unknown;
    const named = compat[name] as (...args: unknown[]) => unknown;
    const cases = [[], [0], [false], [[0, 0]], [2, 3], [[2, 3]], [2, 3, 'sparse']];
    function result(invoke: () => unknown) {
      try {
        const value = invoke();
        if (typeof value === 'object' && value !== null && 'isMatrix' in value) {
          const matrix = requireMembers<{
            storage(): string;
            size(): number[];
            toArray(): unknown[];
            toJSON(): unknown;
          }>(value, 'storage', 'size', 'toArray', 'toJSON');
          return {
            storage: matrix.storage(),
            size: matrix.size(),
            data: matrix.toArray(),
            json: matrix.toJSON(),
          };
        }
        return value;
      } catch (error) {
        if (error instanceof Error) return { name: error.name, message: error.message };
        throw error;
      }
    }
    for (const args of cases) {
      const expected = result(() => oracle(...args));
      expect(result(() => named(...args))).toEqual(expected);
      expect(result(() => local(...args))).toEqual(expected);
    }
    const expected = result(() => oracle(mathjs.fraction(1, 3), 2));
    expect(result(() => named(compat.fraction(1, 3), 2))).toEqual(expected);
    expect(result(() => local(instance.fraction(1, 3), 2))).toEqual(expected);
    for (const format of ['dense', 'sparse']) {
      const value = Reflect.apply(native[name], undefined, [2, 3, format]);
      expect(JSON.parse(JSON.stringify(value))).toHaveProperty('mathts');
    }
  }
);

it.each(['identity', 'ones', 'zeros'] as const)(
  'exposes MathJS signatures for native-backed %s construction',
  (name) => {
    for (const [actual, expected] of [
      [compat, mathjs],
      [compat.create(compat.all), mathjs.create(mathjs.all)],
      [
        compat.create(compat.all, { matrix: 'Array', number: 'BigNumber' }),
        mathjs.create(mathjs.all, { matrix: 'Array', number: 'BigNumber' }),
      ],
    ] as const) {
      const signatures = Reflect.get(actual[name], 'signatures');
      const reference = Reflect.get(expected[name], 'signatures');
      expect(Object.keys(signatures)).toEqual(Object.keys(reference));
      function run(api: typeof actual | typeof expected, key: string) {
        const signature = Reflect.get(api[name], 'signatures')[key];
        const operands: Record<string, () => unknown> = {
          number: () => 2,
          BigNumber: () => Reflect.apply(api.bignumber, undefined, [2]),
          string: () => 'dense',
          Array: () => [2, 3],
          Matrix: () => Reflect.apply(api.matrix, undefined, [[2, 3]]),
          '...number|BigNumber|string': () => [2, 3, 'sparse'],
        };
        const args = key === '' ? [] : key.split(',').map((type) => operands[type]());
        const value = signature(...args);
        return [api.typeOf(value), api.format(value), JSON.parse(JSON.stringify(value))];
      }
      for (const key of Object.keys(reference)) {
        expect(signatures[key].length).toBe(reference[key].length);
        expect(run(actual, key)).toEqual(run(expected, key));
      }
    }
  }
);

it('exposes MathJS matrixFromFunction signatures with compatible storage and JSON', () => {
  for (const [actual, expected] of [
    [compat, mathjs],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    const signatures = Reflect.get(actual.matrixFromFunction, 'signatures');
    const reference = Reflect.get(expected.matrixFromFunction, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(reference));
    for (const key of Object.keys(reference)) {
      expect(signatures[key].length).toBe(reference[key].length);
      for (const storage of ['dense', 'sparse']) {
        function run(
          api: typeof actual | typeof expected,
          invoke: (...args: unknown[]) => unknown
        ) {
          const calls: number[][] = [];
          const generate = (index: number[]) => {
            calls.push([...index]);
            return index[0] - index[1];
          };
          const operands: Record<string, unknown> = {
            Array: [2, 3],
            Matrix: Reflect.apply(api.matrix, undefined, [[2, 3]]),
            function: generate,
          };
          const formats = [storage, 'number'];
          const args = key
            .split(',')
            .map((type) => (type === 'string' ? formats.shift() : operands[type]));
          const result = invoke(...args);
          return [api.typeOf(result), JSON.parse(JSON.stringify(result)), calls];
        }
        const expectedValue = run(expected, reference[key]);
        expect(run(actual, signatures[key])).toEqual(expectedValue);
        expect(run(actual, actual.matrixFromFunction as (...args: unknown[]) => unknown)).toEqual(
          expectedValue
        );
      }
    }
  }
});

it('keeps MathJS sparse generation order through iteration, revival, and mutation', () => {
  const generate = ([row, col]: number[]) => (row === 1 && col === 0 ? 0 : row + col + 1);
  const args = [[3, 2], generate, 'sparse'];
  type SparseResult = {
    toArray(): unknown;
    forEach(callback: (cell: unknown, index: number[]) => void, skipZeros: boolean): void;
    set(index: number[], value: number): void;
  };
  const expected = Reflect.apply(mathjs.matrixFromFunction, undefined, args) as SparseResult;
  const actual = Reflect.apply(compat.matrixFromFunction, undefined, args) as SparseResult;
  const payload = JSON.stringify(expected);
  expect(JSON.stringify(actual)).toEqual(payload);
  const revived = JSON.parse(payload, compat.reviver);
  const rhs = [
    [1, 2],
    [3, 4],
    [5, 6],
  ];
  const product = Reflect.apply(compat.dotMultiply, undefined, [actual, rhs]) as SparseResult;
  const expectedProduct = Reflect.apply(mathjs.dotMultiply, undefined, [
    expected,
    rhs,
  ]) as SparseResult;
  expect(product.toArray()).toEqual(expectedProduct.toArray());
  function inspect(value: SparseResult) {
    const seen: unknown[] = [];
    value.forEach((cell: unknown, index: number[]) => seen.push([cell, index]), true);
    value.set([1, 0], 10);
    return [seen, value.toArray(), JSON.parse(JSON.stringify(value))];
  }
  const expectedAfterSet = inspect(expected);
  expect(inspect(actual)).toEqual(expectedAfterSet);
  expect(inspect(revived)).toEqual(expectedAfterSet);
});

it('stores every generated sparse entry in native column order', () => {
  const calls: number[][] = [];
  const run = native.matrixFromFunction as (...args: unknown[]) => unknown;
  const value = run(
    [2, 3],
    (index: number[]) => {
      calls.push([...index]);
      return index[0] - index[1];
    },
    'sparse'
  );
  expect(calls).toEqual([
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [0, 2],
    [1, 2],
  ]);
  expect(JSON.parse(JSON.stringify(value))).toEqual({
    mathts: 'SparseMatrix',
    values: [1, -1, -2, -1],
    index: [1, 0, 0, 1],
    ptr: [0, 1, 2, 4],
    size: [2, 3],
  });
});

it('updates, deletes, and reinserts sparse cells in MathJS column order', () => {
  type SparseResult = {
    get(index: number[]): unknown;
    set(index: number[], value: number): void;
    forEach(callback: (cell: unknown, index: number[]) => void, skipZeros?: boolean): void;
    toArray(): unknown;
  };
  const args = [[3, 2], ([row, col]: number[]) => row + (col === 0 ? 1 : 10), 'sparse'];
  const actual = Reflect.apply(compat.matrixFromFunction, undefined, args) as SparseResult;
  const expected = Reflect.apply(mathjs.matrixFromFunction, undefined, args) as SparseResult;
  function snapshot(value: SparseResult) {
    const stored: [number[], unknown][] = [];
    const all: [number[], unknown][] = [];
    value.forEach((cell, index) => stored.push([index, cell]), true);
    value.forEach((cell, index) => all.push([index, cell]));
    return [JSON.stringify(value), value.toArray(), value.get([0, 0]), stored, all];
  }

  const operations: [number[], number][] = [
    [[0, 0], 99], // Replace the trailing row in a descending column.
    [[1, 0], 0], // Delete a middle row and shift pointers for later columns.
    [[1, 0], 0], // Leave a missing zero unstored.
    [[1, 0], 44], // Reinsert at the head and leave the other rows in place.
  ];
  for (const [index, value] of operations) {
    actual.set(index, value);
    expected.set(index, value);
    expect(snapshot(actual)).toEqual(snapshot(expected));
  }

  const payload = JSON.stringify(expected);
  const revived = JSON.parse(payload, compat.reviver) as SparseResult;
  const revivedOracle = JSON.parse(payload, mathjs.reviver) as SparseResult;
  expect(snapshot(revived)).toEqual(snapshot(revivedOracle));
  for (const [index, value] of operations) {
    revived.set(index, value);
    revivedOracle.set(index, value);
    expect(snapshot(revived)).toEqual(snapshot(revivedOracle));
  }
});

it('exposes MathJS matrix constructor signatures and preserves copied storage', () => {
  const generate = ([row, col]: number[]) => row + col + 1;
  const array = [
    [1, 0],
    [0, 2],
  ];
  const cases = [
    ['', []],
    ['string', ['sparse']],
    ['string,string', ['sparse', 'number']],
    ['Array', [array]],
    ['Matrix', []],
    ['Array,string', [array, 'sparse']],
    ['Matrix,string', ['sparse']],
    ['Matrix,string', ['dense']],
    ['Array,string,string', [array, 'sparse', 'number']],
    ['Matrix,string,string', ['sparse', 'number']],
  ] as const;
  for (const [actual, expected] of [
    [compat, mathjs],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    const signatures = Reflect.get(actual.matrix, 'signatures');
    const reference = Reflect.get(expected.matrix, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(reference));
    const actualInput = Reflect.apply(actual.matrixFromFunction, undefined, [
      [2, 2],
      generate,
      'sparse',
      'number',
    ]);
    const expectedInput = Reflect.apply(expected.matrixFromFunction, undefined, [
      [2, 2],
      generate,
      'sparse',
      'number',
    ]);
    for (const [key, args] of cases) {
      const matrixInput = key.startsWith('Matrix');
      const result = signatures[key](...(matrixInput ? [actualInput, ...args] : args));
      const referenceResult = reference[key](...(matrixInput ? [expectedInput, ...args] : args));
      expect(signatures[key].length).toBe(reference[key].length);
      expect(JSON.stringify(result)).toEqual(JSON.stringify(referenceResult));
      if (matrixInput) {
        expect(result).not.toBe(actualInput);
        result.set([0, 0], 88);
        expect(JSON.stringify(actualInput)).toEqual(JSON.stringify(expectedInput));
      }
    }
  }
});

it('uses the owning instance tolerance in direct sparse matrix construction', () => {
  const lenient = compat.create(compat.all, { absTol: 0.01 });
  const strict = compat.create(compat.all, { absTol: 0.00001 });
  const expected = mathjs.create(mathjs.all, { absTol: 0.01 });
  const arrays = [[0.001, 1]];
  const fromArray = (api: typeof lenient | typeof expected) =>
    Reflect.get(api.matrix, 'signatures')['Array,string'](arrays, 'sparse');
  expect(JSON.stringify(fromArray(lenient))).toEqual(JSON.stringify(fromArray(expected)));
  expect(fromArray(strict).toArray()).toEqual(arrays);
  expect(fromArray(lenient).toArray()).toEqual([[0, 1]]);
});
