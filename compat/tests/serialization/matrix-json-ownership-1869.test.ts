import { expect, it } from 'vitest';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { reviver as nativeReviver } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import * as oracle from 'mathjs';
import { all, create, createReviver, reviver } from '../../src/index.js';

const math = create(all);
const data = [
  [1, 0],
  [0, 2],
];

it('keeps the native and compatibility matrix schemas on their own writers and readers', () => {
  const previous = getJsonTypeKey();
  setJsonTypeKey('mathts');
  try {
    for (const name of ['DenseMatrix', 'SparseMatrix', 'ImmutableDenseMatrix'] as const) {
      const native = new factory_compatBridge.constructors[name](data);
      const compat = new math[name](data);
      const nativeText = JSON.stringify(native);
      const compatText = JSON.stringify(compat);
      expect(JSON.parse(nativeText).mathts).toBe(name);
      expect(compatText).toBe(nativeText.replace('"mathts"', '"mathjs"'));
      expect(JSON.stringify(compat.clone())).toBe(compatText);

      for (const text of [nativeText, compatText]) {
        expect(JSON.stringify(JSON.parse(text, nativeReviver))).toBe(nativeText);
        expect(JSON.stringify(JSON.parse(text, reviver))).toBe(compatText);
        expect(JSON.stringify(JSON.parse(text, math.reviver))).toBe(compatText);
      }
    }

    const index = math.index([1, 0], new math.Range(0, 2));
    const compatText = JSON.stringify(index);
    expect(JSON.parse(compatText)).toEqual({
      mathjs: 'Index',
      dimensions: [
        { mathjs: 'ImmutableDenseMatrix', data: [1, 0], size: [2] },
        { mathjs: 'Range', start: 0, end: 2, step: 1 },
      ],
    });
    const nativeText = compatText.replaceAll('"mathjs"', '"mathts"');
    for (const text of [nativeText, compatText]) {
      expect(JSON.stringify(JSON.parse(text, nativeReviver))).toBe(nativeText);
      expect(JSON.stringify(JSON.parse(text, math.reviver))).toBe(compatText);
    }
  } finally {
    setJsonTypeKey(previous);
  }
});

it('preserves the owner of fresh matrix method and static factory results', () => {
  const previous = getJsonTypeKey();
  setJsonTypeKey('mathts');
  try {
    for (const format of ['dense', 'sparse'] as const) {
      const value = format === 'dense' ? new math.DenseMatrix(data) : new math.SparseMatrix(data);
      const expected = format === 'dense' ? 'DenseMatrix' : 'SparseMatrix';
      for (const result of [
        value.map((n: unknown) => Number(n)),
        value.diagonal(),
        ...value.columns(),
        value.subset(new math.Index([0, 1], [1])),
      ]) {
        expect(JSON.parse(JSON.stringify(result)).mathjs).toBe(expected);
      }
    }
    for (const name of ['DenseMatrix', 'SparseMatrix'] as const) {
      expect(JSON.parse(JSON.stringify(math[name].diagonal([2, 2], 3))).mathjs).toBe(name);
      const native = factory_compatBridge.constructors[name].diagonal([2, 2], 3);
      expect(JSON.parse(JSON.stringify(native)).mathts).toBe(name);
    }
  } finally {
    setJsonTypeKey(previous);
  }
});

it('matches the direct MathJS reviver factory metadata and uses its supplied class scope', () => {
  const upstream = oracle.create(oracle.all);
  const expected = Reflect.apply(Reflect.get(oracle, 'createReviver'), undefined, [
    { classes: upstream },
  ]) as (key: string, value: unknown) => unknown;
  const actual = createReviver({ classes: math });
  for (const property of ['name', 'length']) {
    expect(Object.getOwnPropertyDescriptor(actual, property)).toEqual(
      Object.getOwnPropertyDescriptor(expected, property)
    );
  }
  for (const name of ['DenseMatrix', 'SparseMatrix'] as const) {
    const value = Reflect.construct(Reflect.get(upstream, name), [data]);
    const text = JSON.stringify(value);
    const revived = JSON.parse(text, actual);
    expect(revived.constructor).toBe(math[name]);
    expect(revived.toJSON()).toEqual(JSON.parse(text, expected).toJSON());
  }
});
