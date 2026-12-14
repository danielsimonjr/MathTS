import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { oracleSignature } from '../parity/oracle-harness/oracle-signature.js';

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

// These existing positive rows exercise overloads outside the named operand pool
// and pinned documentation examples. An identical exception on both sides is a failure.
const positiveRows: Record<string, { index: number; key: string }> = {
  intersect: { index: 0, key: 'Array,Array,Array,Array' },
  hypot: { index: 3, key: 'Array' },
  setSize: { index: 0, key: 'Array,boolean' },
};

for (const [name, inputs] of Object.entries(cases)) {
  it(`matches MathJS ${name} overloads on named, default, and full surfaces`, () => {
    for (const [label, actual, oracle] of surfaces) {
      for (const [index, args] of inputs.entries()) {
        const expected = observe(oracle, name, args);
        const witness = positiveRows[name];
        if (label === 'named' && witness?.index === index) {
          expect(expected.ok, name).toBe(true);
          expect(oracleSignature(oracle[name as keyof typeof oracle], args), name).toBe(
            witness.key
          );
        }
        expect(observe(actual, name, args), `${label}.${name}(${JSON.stringify(args)})`).toEqual(
          expected
        );
      }
    }
  });
}

it('applies each zero-based axis using the sum function from the same surface', () => {
  const matrix = [
    [1, 2],
    [3, 4],
  ];
  expect(oracleSignature(mathjs.apply, [matrix, 0, mathjs.sum])).toBe('Array,number,function');
  for (const axis of [0, 1]) {
    const sumSlices = (math: typeof mathjs | typeof compat | typeof compat.default) =>
      Reflect.apply(math.apply, math, [matrix, axis, math.sum]);
    const expected = sumSlices(mathjs);
    for (const math of [compat, compat.default]) {
      expect(sumSlices(math)).toEqual(expected);
    }
  }
});

it('computes KL divergence directly from two distributions', () => {
  const p = [1, 3];
  const q = [2, 2];
  expect(oracleSignature(mathjs.kldivergence, [p, q])).toBe('Array,Array');
  const expected = mathjs.kldivergence(p, q);
  for (const math of [compat, compat.default]) {
    expect(math.kldivergence(p, q)).toBe(expected);
  }
});

it('maps zero-based slices with the sum function from the same surface', () => {
  const matrix = [
    [1, 2],
    [3, 4],
  ];
  const sumRows = (math: typeof mathjs | typeof compat | typeof compat.default) =>
    Reflect.apply(math.mapSlices, math, [matrix, 1, math.sum]);
  expect(oracleSignature(mathjs.mapSlices, [matrix, 1, mathjs.sum])).toBe('Array,number,function');
  const expected = sumRows(mathjs);
  for (const math of [compat, compat.default]) {
    expect(sumRows(math)).toEqual(expected);
  }
});

it('squeezes nested arrays through the named and default bindings', () => {
  const input = [[[4, 5]]];
  expect(oracleSignature(mathjs.squeeze, [input])).toBe('Array');
  const expected = mathjs.squeeze(input);
  expect(compat.squeeze(input)).toEqual(expected);
  expect(compat.default.squeeze(input)).toEqual(expected);
});
