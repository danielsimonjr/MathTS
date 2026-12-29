import * as shim from '../../src/index.js';
import * as oracle from 'mathjs';
import { NumericError } from '@danielsimonjr/mathts-core';
import { expect, it } from 'vitest';

const cases = [
  {
    name: 'inv',
    factory: 'createInv',
    signature: 'Array',
    dependency: 'det',
    args: [
      [
        [1, 2],
        [2, 4],
      ],
    ],
    valid: [
      [
        [1, 2],
        [3, 4],
      ],
    ],
  },
  {
    name: 'lsolve',
    factory: 'createLsolve',
    signature: 'Array,Array',
    dependency: 'isZero',
    args: [
      [
        [0, 0],
        [1, 1],
      ],
      [1, 2],
    ],
    valid: [
      [
        [0, 0],
        [1, 1],
      ],
      [1, 2],
    ],
  },
  {
    name: 'sqrtm',
    factory: 'createSqrtm',
    signature: 'Array',
    dependency: 'inv',
    args: [
      [
        [0, 1],
        [0, 0],
      ],
    ],
    valid: [
      [
        [1, 0],
        [0, 1],
      ],
    ],
  },
];

function thrown(run: () => unknown): Error {
  try {
    run();
  } catch (error) {
    if (error instanceof Error) return error;
    throw error;
  }
  throw new Error('Expected a solver failure');
}

function operations(api: object, row: (typeof cases)[number], override?: () => never) {
  const full = Reflect.get(api, 'create')(Reflect.get(api, 'all'));
  const factory = Reflect.get(api, row.factory);
  const selected = Reflect.get(api, 'create')(Reflect.get(api, row.name + 'Dependencies'));
  const scope = Object.fromEntries(factory.dependencies.map((key: string) => [key, full[key]]));
  if (override) {
    scope[row.dependency] = override;
    selected.import({ [row.dependency]: override }, { override: true });
  }
  return [factory(scope), selected[row.name]].flatMap((fn) => {
    expect(full.typed.find(fn, row.signature)).toBe(fn.signatures[row.signature]);
    return [fn, fn.signatures[row.signature]];
  });
}

it.each(cases)(
  'preserves the $name factory failure on ordinary and exact selected dispatch',
  (row) => {
    const reference = operations(oracle, row);
    for (const [index, candidate] of operations(shim, row).entries()) {
      const actual = thrown(() => candidate(...row.args));
      const expected = thrown(() => reference[index](...row.args));
      expect(actual.constructor).toBe(expected.constructor);
      expect(actual.name).toBe(expected.name);
      expect(actual.message).toBe(expected.message);
      expect(Object.keys(actual)).toEqual(Object.keys(expected));
    }
  }
);

it.each(cases)('preserves errors thrown by caller-supplied $dependency implementations', (row) => {
  const sentinel = new NumericError({ reason: 'singular', fn: row.name });
  const fail = () => {
    throw sentinel;
  };
  for (const api of [oracle, shim]) {
    for (const fn of operations(api, row, fail))
      expect(thrown(() => fn(...row.valid))).toBe(sentinel);
  }
});

it.each(['identity', 'abs', 'divideScalar', 'unaryMinus', 'multiply', 'addScalar'])(
  'inv forwards numeric elimination to the caller-supplied %s',
  (dependency) => {
    const sentinel = new Error(dependency);
    const fail = () => {
      throw sentinel;
    };
    const values = [
      [3, 1, 0],
      [1, 3, 1],
      [0, 1, 3],
    ];
    for (const fn of operations(shim, { ...cases[0], dependency }, fail)) {
      expect(thrown(() => fn(values))).toBe(sentinel);
    }
  }
);
