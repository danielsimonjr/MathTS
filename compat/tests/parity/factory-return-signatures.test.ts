import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const mathjsFactories = mathjs as unknown as Record<string, (scope: object) => unknown>;

interface CbrtDispatch {
  (value: number): number;
  (value: number, allRoots: true): { valueOf(): unknown };
  signatures: Record<string, unknown>;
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
