import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../../../dist/index.js';
import { CALLS } from '../../fixtures/public-api-calls.js';

const cases = [
  'solveODESystem',
  'stiffODESolver',
  'solveBVP',
  'odeAdaptiveStep',
  'eventDetection',
] as const;
const forms = {
  rankOne: (v: number[]) => math.matrix(v),
  row: (v: number[]) => math.matrix([v]),
  column: (v: number[]) => math.sparse(v.map((x) => [x])),
  nativeDense: (v: number[]) => DenseMatrix.fromArray([v]),
  nativeSparse: (v: number[]) => SparseMatrix.fromDense(DenseMatrix.fromArray(v.map((x) => [x]))),
};
for (const name of cases) {
  it(`preserves array callbacks and solution records for ${name}`, () => {
    const invoke = math[name] as (...args: unknown[]) => unknown;
    const args = CALLS[name][0];
    const expected = invoke(...args);
    for (const make of Object.values(forms)) {
      const converted = args.map((arg) => {
        if (Array.isArray(arg)) return make(arg);
        if (typeof arg !== 'function') return arg;
        return (...values: unknown[]) => {
          if (values.some((value) => typeof value !== 'number' && !Array.isArray(value)))
            throw new Error('Callback state must be an array');
          return arg(...values);
        };
      });
      expect(invoke(...converted)).toEqual(expected);
      const names = converted.map((_, i) => 'a' + i);
      const scope = Object.fromEntries(names.map((key, i) => [key, converted[i]]));
      expect(math.evaluate(name + '(' + names.join(',') + ')', scope)).toEqual(expected);
    }
  });
}
it('resolves ambiguous two-component stiff states in both argument orders', () => {
  const f = () => [0, 0];
  const span = math.matrix([[0], [1]]);
  const state = math.matrix([[7, 2]]);
  const expected = math.stiffODESolver(f, [0, 1], [7, 2]);
  expect(math.stiffODESolver(f, span, state)).toEqual(expected);
  expect(math.stiffODESolver(f, state, span, { legacyArgumentOrder: true })).toEqual(expected);
  expect(() =>
    math.stiffODESolver(
      f,
      math.matrix([
        [0, 1],
        [1, 2],
      ]),
      state
    )
  ).toThrow(/vector/);
});
