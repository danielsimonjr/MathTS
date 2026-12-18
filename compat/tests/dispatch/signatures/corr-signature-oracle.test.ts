import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('exposes the two MathJS correlation signatures and keeps mixed argument conversion', () => {
  const signatures = (fn: unknown) =>
    (fn as { signatures: Record<string, (a: unknown, b: unknown) => unknown> }).signatures;
  const expected = signatures(mathjs.corr);
  const a = [2, 4, 6, 8];
  const b = [1, 2, 3, 6];
  const c = [
    [1, 2, 3],
    [4, 5, 7],
  ];
  const d = [
    [3, 6, 7],
    [1, 2, 3],
  ];
  for (const api of [compat, compat.create(compat.all)]) {
    const actual = signatures(api.corr);
    expect(Object.keys(actual)).toEqual(Object.keys(expected));
    expect(actual['Array,Array'](a, b)).toEqual(expected['Array,Array'](a, b));
    expect(api.format(actual['Matrix,Matrix'](api.matrix(c), api.matrix(d)))).toBe(
      mathjs.format(expected['Matrix,Matrix'](mathjs.matrix(c), mathjs.matrix(d)))
    );
    expect(api.format(api.corr(a, api.matrix(b)))).toBe(
      mathjs.format(mathjs.corr(a, mathjs.matrix(b)))
    );
  }
});
