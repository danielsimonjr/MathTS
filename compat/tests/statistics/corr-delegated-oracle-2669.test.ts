import { expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '../../src/index.js';

const instance = compat.create(compat.all);
const apis = [instance, compat];

it('matches mathjs values and result classes for every Array and Matrix pairing', () => {
  const a = [
      [1, 2, 3],
      [3, 1, 4],
    ],
    b = [
      [3, 2, 1],
      [2, 4, 1],
    ];
  for (const left of [false, true])
    for (const right of [false, true]) {
      const expected = mathjs.corr(left ? mathjs.matrix(a) : a, right ? mathjs.matrix(b) : b);
      for (const api of apis) {
        const result = api.corr(left ? api.matrix(a) : a, right ? api.matrix(b) : b);
        if (!result || typeof result !== 'object') throw new Error('Expected Array or Matrix');
        expect(result.constructor.name).toBe(expected.constructor.name);
        expect(result.valueOf()).toStrictEqual(expected.valueOf());
      }
    }
});

function failure(run: () => unknown) {
  try {
    run();
  } catch (e) {
    if (e instanceof Error) return [e.constructor.name, e.message];
    throw e;
  }
  throw new Error('Expected corr to throw');
}

it('matches mathjs empty-row errors in either argument', () => {
  for (const [a, b] of [
    [[3], [[]]],
    [[[]], [3]],
    [[NaN], [[]]],
  ]) {
    const expected = failure(() => mathjs.corr(a, b));
    for (const api of apis) expect(failure(() => api.corr(a, b))).toEqual(expected);
  }
});

it('exposes the two mathjs signatures on the instance and factory product', () => {
  const keys = (fn: unknown) => Object.keys((fn as { signatures: object }).signatures);
  const expected = keys(mathjs.corr);
  expect(expected).toHaveLength(2);
  expect(keys(instance.corr)).toEqual(expected);
  expect(keys(compat.createCorr(compat))).toEqual(expected);
});
