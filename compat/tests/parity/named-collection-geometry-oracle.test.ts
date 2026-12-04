import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type Surface = Record<string, (...args: unknown[]) => unknown>;

const surfaces = [
  ['named', compat, mathjs],
  ['default', compat.default, mathjs.create(mathjs.all)],
  ['full', compat.create(compat.all), mathjs.create(mathjs.all)],
] as const;

function observe(surface: unknown, name: string, args: unknown[]) {
  try {
    return { ok: true, value: (surface as Surface)[name](...args) };
  } catch (error) {
    const { name, message, data } = error as Error & { data?: unknown };
    return { ok: false, name, message, data };
  }
}

const cases: Record<string, unknown[][]> = {
  intersect: [
    [
      [0, 0],
      [2, 2],
      [0, 2],
      [2, 0],
    ],
    [
      [0, 0],
      [2, 0],
      [0, 1],
      [2, 1],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 1, 0],
      [1, 0, 1],
    ],
    [
      [0, 0, 0],
      [1, 0, 0],
      [0, 0, 1],
      [1, 0, 1],
    ],
    [[[0, 0]], [[2, 2]], [[0, 2]], [[2, 0]]],
    [[0, 0], [1, 1], [0, 2], [1]],
  ],
  mode: [
    [1, 2, 2, 3],
    [1, 1, 2, 2, 3],
    ['a', 'b', 'a'],
    [
      [1, 2, 2],
      [2, 3, 3],
    ],
    [],
  ],
  hypot: [[3], [3, 4], [3, 4, 12], [[3, 4]], [['3', '4']], []],
  setSize: [
    [[1, 2, 3], false],
    [[1, 2, 3], true],
    [
      [
        [1, 2],
        [2, 3],
      ],
      false,
    ],
    [[1, 2, 3], 'bad'],
  ],
};

for (const [name, inputs] of Object.entries(cases)) {
  it(`matches MathJS ${name} overloads on named, default, and full surfaces`, () => {
    for (const [label, actual, oracle] of surfaces) {
      for (const args of inputs) {
        expect(observe(actual, name, args), `${label}.${name}(${JSON.stringify(args)})`).toEqual(
          observe(oracle, name, args)
        );
      }
    }
  });
}
