import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const mathjsFactories = mathjs as unknown as Record<string, (scope: object) => unknown>;

interface ScalarDispatch {
  (value: number): number;
  signatures: Record<string, unknown>;
}

interface CbrtDispatch extends ScalarDispatch {
  (value: number): number;
  (value: number, allRoots: true): { valueOf(): unknown };
}

it('matches the signatures and numeric conversion of the directly constructed cbrt', () => {
  const actual = compat.createCbrt(compat.create(compat.all) as never) as unknown as CbrtDispatch;
  const expected = mathjsFactories.createCbrt(mathjs.create(mathjs.all)) as unknown as CbrtDispatch;

  expect(compat.createCbrt).toBe(compat.all.createCbrt);
  expect(Object.keys(actual.signatures)).toEqual(Object.keys(expected.signatures));
  expect(actual(8)).toBe(expected(8));

  const observedRoots = actual(8, true).valueOf() as Array<{ re: number; im: number }>;
  const expectedRoots = expected(8, true).valueOf() as Array<{ re: number; im: number }>;
  expect(observedRoots).toHaveLength(expectedRoots.length);
  for (const [index, root] of expectedRoots.entries()) {
    expect(observedRoots[index].re).toBeCloseTo(root.re, 12);
    expect(observedRoots[index].im).toBeCloseTo(root.im, 12);
  }
});

it.each(['createGamma', 'createLgamma', 'createZeta'] as const)(
  'matches returned signatures and numeric evaluation for %s',
  (name) => {
    const actual = compat[name](compat.create(compat.all) as never) as unknown as ScalarDispatch;
    const expected = mathjsFactories[name](mathjs.create(mathjs.all)) as unknown as ScalarDispatch;
    expect(compat[name]).toBe(compat.all[name]);
    expect(Object.keys(actual.signatures)).toEqual(Object.keys(expected.signatures));
    expect(actual(2.5)).toBeCloseTo(expected(2.5), 12);
  }
);

it('matches the typed surface of a directly constructed size function', () => {
  const scope = compat.create(compat.all);
  const oracleScope = mathjs.create(mathjs.all);
  const actual = compat.createSize({ typed: scope.typed } as never);
  const expected = mathjsFactories.createSize({ typed: oracleScope.typed }) as typeof actual;

  expect(Reflect.ownKeys(actual)).toEqual(Reflect.ownKeys(expected));
  expect(Object.getOwnPropertyDescriptor(actual, 'name')).toEqual(
    Object.getOwnPropertyDescriptor(expected, 'name')
  );
  expect(actual.length).toBe(expected.length);
  expect(
    actual([
      [1, 2, 3],
      [4, 5, 6],
    ])
  ).toEqual(
    expected([
      [1, 2, 3],
      [4, 5, 6],
    ])
  );
});

it.each(['createFormat', 'createSqrt', 'createUnaryMinus'] as const)(
  'matches the returned scalar signature table and call for %s',
  (name) => {
    type Dispatch = ((value: number) => unknown) & Pick<ScalarDispatch, 'signatures'>;
    const actual = compat[name](compat.create(compat.all) as never) as unknown as Dispatch;
    const expected = mathjsFactories[name](mathjs.create(mathjs.all)) as Dispatch;
    expect(compat[name]).toBe(compat.all[name]);
    expect(Object.keys(actual.signatures)).toEqual(Object.keys(expected.signatures));
    expect(actual(9)).toEqual(expected(9));
  }
);

it.each(['createLeftShift', 'createRightArithShift'] as const)(
  'matches the returned signature order and array dispatch for %s',
  (name) => {
    type Shift = ((value: number[], amount: number) => number[]) &
      Pick<ScalarDispatch, 'signatures'>;
    const actual = compat[name](compat.create(compat.all) as never) as unknown as Shift;
    const expected = mathjsFactories[name](mathjs.create(mathjs.all)) as Shift;
    expect(compat[name]).toBe(compat.all[name]);
    expect(Object.keys(actual.signatures)).toEqual(Object.keys(expected.signatures));
    expect(actual([4, 8], 1)).toEqual(expected([4, 8], 1));
  }
);

it.each([
  ['createMultiply', [3, 4]],
  ['createMultinomial', [[2, 3, 4]]],
  ['createStirlingS2', [5, 3]],
] as const)('matches returned signature order and evaluation for %s', (name, operands) => {
  type Dispatch = ((...args: unknown[]) => unknown) & Pick<ScalarDispatch, 'signatures'>;
  const actual = compat[name](compat.create(compat.all) as never) as unknown as Dispatch;
  const expected = mathjsFactories[name](mathjs.create(mathjs.all)) as Dispatch;
  expect(compat[name]).toBe(compat.all[name]);
  expect(Object.keys(actual.signatures)).toEqual(Object.keys(expected.signatures));
  expect(actual(...operands)).toEqual(expected(...operands));
});

it.each(['createIdentity', 'createOnes', 'createZeros'] as const)(
  'matches signature keys and converted bigint sizes for direct %s',
  (name) => {
    type MatrixFactory = ((...args: unknown[]) => { valueOf(): unknown }) & {
      signatures: Record<string, (sizes: Array<number | bigint>) => { valueOf(): unknown }>;
    };
    const actual = compat[name](compat.create(compat.all) as never) as unknown as MatrixFactory;
    const expected = mathjsFactories[name](mathjs.create(mathjs.all)) as MatrixFactory;

    expect(compat[name]).toBe(compat.all[name]);
    expect(Object.keys(actual.signatures)).toEqual(Object.keys(expected.signatures));
    expect(actual(2n).valueOf()).toEqual(expected(2n).valueOf());
    expect(actual(2, 3).valueOf()).toEqual(expected(2, 3).valueOf());

    if (name !== 'createIdentity') {
      const signature = '...number|BigNumber|string';
      expect(actual.signatures[signature]([2, 3]).valueOf()).toEqual(
        expected.signatures[signature]([2, 3]).valueOf()
      );
      expect(() => actual.signatures[signature]([2n])).toThrow(
        `Parameters in function ${name.slice(6).toLowerCase()} must be positive integers`
      );
      expect(() => expected.signatures[signature]([2n])).toThrow(
        `Parameters in function ${name.slice(6).toLowerCase()} must be positive integers`
      );
    }
  }
);
