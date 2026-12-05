import * as compat from '@danielsimonjr/mathts-compat';
import { isMatrix as isBoxedMatrix } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix as NativeDenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('keeps ImmutableDenseMatrix markers, inherited constructor, instanceof, Index, and reviver ownership like MathJS', () => {
  for (const [actual, expected] of [
    [compat, mathjs],
    [compat.default, mathjs.create(mathjs.all)],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    const Actual = actual.ImmutableDenseMatrix;
    const Expected = Reflect.get(expected, 'ImmutableDenseMatrix') as typeof Actual;
    const ActualDense = actual.DenseMatrix;
    const ExpectedDense = Reflect.get(expected, 'DenseMatrix') as typeof ActualDense;
    const value = new Actual([[1, 2]]);
    const oracle = new Expected([[1, 2]]);

    expect(Object.getOwnPropertyDescriptor(Actual.prototype, 'constructor')).toEqual(
      Object.getOwnPropertyDescriptor(Expected.prototype, 'constructor')
    );
    expect(Actual.prototype.constructor).toBe(ActualDense);
    expect(Expected.prototype.constructor).toBe(ExpectedDense);
    expect(value.constructor).toBe(ActualDense);

    for (const key of ['type', 'isImmutableDenseMatrix'] as const) {
      expect(Object.getOwnPropertyDescriptor(value, key)).toEqual(
        Object.getOwnPropertyDescriptor(oracle, key)
      );
      expect(Object.getOwnPropertyDescriptor(Actual.prototype, key)).toEqual(
        Object.getOwnPropertyDescriptor(Expected.prototype, key)
      );
    }
    expect(value).toBeInstanceOf(Actual);
    expect(value).toBeInstanceOf(ActualDense);
    expect(value.type).toBe(oracle.type);
    expect(value.isImmutableDenseMatrix).toBe(oracle.isImmutableDenseMatrix);
    expect(value.clone().type).toBe(oracle.clone().type);

    const index = new actual.Index([0, 1]);
    const dim0 = index.dimension(0);
    expect(Object.getPrototypeOf(dim0)).toBe(Actual.prototype);
    expect(dim0).toBeInstanceOf(Actual);
    expect(dim0).toBeInstanceOf(ActualDense);

    const revived = JSON.parse(JSON.stringify(value), actual.reviver);
    const oracleRevived = JSON.parse(JSON.stringify(oracle), expected.reviver);
    expect(Object.getPrototypeOf(revived)).toBe(Actual.prototype);
    expect(revived).toBeInstanceOf(Actual);
    expect(revived).toBeInstanceOf(ActualDense);
    expect(revived.type).toBe(oracleRevived.type);
    expect(revived.isImmutableDenseMatrix).toBe(oracleRevived.isImmutableDenseMatrix);

    class SubImmutable extends Actual {}
    const sub = new SubImmutable([[3, 4]]);
    expect(sub).toBeInstanceOf(SubImmutable);
    expect(sub).toBeInstanceOf(Actual);
    expect(sub).toBeInstanceOf(ActualDense);
    expect(sub.constructor).toBe(SubImmutable);
  }
});

it('preserves boxed string-array and native numeric storage for named DenseMatrix subclasses', () => {
  const compatObj: object = compat;
  const NamedDense: new (...args: unknown[]) => {
    isMatrix?: boolean;
    isDenseMatrix?: boolean;
    toArray(): unknown;
    get(index: number[]): unknown;
  } = Reflect.get(compatObj, 'DenseMatrix');

  class BoxedDense extends NamedDense {
    tag() {
      return 'boxed';
    }
  }
  const boxed = new BoxedDense([['a', 'b']]);
  expect(boxed).toBeInstanceOf(BoxedDense);
  expect(boxed).toBeInstanceOf(compat.DenseMatrix);
  expect(boxed.constructor).toBe(BoxedDense);
  expect(boxed.isMatrix).toBe(true);
  expect(boxed.isDenseMatrix).toBe(true);
  expect(compat.isMatrix(boxed)).toBe(true);
  expect(boxed.toArray()).toEqual([['a', 'b']]);
  expect(boxed.get([0, 1])).toBe('b');
  expect(boxed.tag()).toBe('boxed');

  class NumericDense extends NamedDense {}
  const native = new NumericDense(2, 2, Float64Array.of(1, 0, 0, 2));
  expect(native).toBeInstanceOf(NumericDense);
  expect(native).toBeInstanceOf(compat.DenseMatrix);
  expect(native).toBeInstanceOf(NativeDenseMatrix);
  expect(native.constructor).toBe(NumericDense);
  expect(isBoxedMatrix(native)).toBe(false);
});
