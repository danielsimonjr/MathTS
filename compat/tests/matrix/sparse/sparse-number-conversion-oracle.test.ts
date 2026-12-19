import { requireMembers } from '../../helpers/runtime-surface.js';
import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';

it('matches BigNumber expression conversion to a number sparse matrix', () => {
  const shim = compat.create(compat.all, { number: 'BigNumber' });
  const oracle = mathjs.create(mathjs.all, { number: 'BigNumber' });
  const expr = 'sparse([3, 0; 5, 0], "number")';
  expect(shim.format(shim.evaluate(expr))).toBe(oracle.format(oracle.evaluate(expr)));
});

it('stores numbers for explicit number sparse matrices built with BigNumber data', () => {
  const shim = compat.create(compat.all);
  const oracle = mathjs.create(mathjs.all);
  const text = '1.234567890123456789';
  const expected = oracle.sparse([[oracle.bignumber(text), oracle.bignumber(0)]], 'number');
  const expectedEntries = [expected.get([0, 0]), expected.get([0, 1])];
  const named = compat.sparse([[compat.bignumber(text), compat.bignumber(0)]], 'number');
  const instance = shim.sparse([[shim.bignumber(text), shim.bignumber(0)]], 'number');
  for (const result of [named, instance]) {
    const matrix = requireMembers<{ get(index: number[]): unknown }>(result, 'get');
    expect([matrix.get([0, 0]), matrix.get([0, 1])]).toEqual(expectedEntries);
  }
});
