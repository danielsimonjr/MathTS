/**
 * #2669 part 1, solveODE row: `solveODE` of the compat instance against the pinned mathjs
 * 15.3.0, and the native `solveODE` against the same oracle. The native step control differs
 * by design, so `src/ode/mathjs-solveode.ts` stays (see its header).
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { solveODE as nativeSolveODE } from '@danielsimonjr/mathts-functions';
import { all, create } from '../../src/index.js';

type Solve = (...args: unknown[]) => unknown;

/** mathjs 15.3.0 ships `solveODE` but its type declarations omit it. */
function oracleSolve(): Solve {
  const value: unknown = Reflect.get(mathjs, 'solveODE');
  if (typeof value !== 'function') throw new Error('mathjs.solveODE missing');
  return (...args: unknown[]): unknown => Reflect.apply(value, undefined, args);
}

function trace(solve: Solve, args: unknown[]): string {
  try {
    return JSON.stringify(solve(...args), (_key, value: unknown) =>
      Object.is(value, -0) ? '-0' : value
    );
  } catch (err) {
    return err instanceof Error ? `ERR ${err.constructor.name}: ${err.message}` : 'ERR';
  }
}

const rhs: Array<[(t: number, y: never) => unknown, unknown]> = [
  [(_t: number, y: number) => y, 1],
  [(_t: number, y: number) => -2 * y, 1],
  [(_t: number, y: number[]) => [y[1], -y[0]], [1, 0]],
  [(t: number) => t, 0],
  [(t: number, y: number) => Math.cos(t) * y, 2],
];
const spans = [
  [0, 1],
  [0, 2],
  [1, 0],
  [0, 0.1],
  [-1, 3],
];
const options = [
  undefined,
  { method: 'RK23' },
  { method: 'RK45' },
  { tol: 1e-8 },
  { firstStep: 0.1 },
  { maxStep: 0.05 },
  { minStep: 0.5 },
  { maxIter: 3 },
  { method: 'foo' },
  { firstStep: -1 },
  { maxStep: 0 },
  { minStep: -1 },
];
const cases: unknown[][] = [];
for (const [f, y0] of rhs)
  for (const span of spans)
    for (const option of options)
      cases.push(option === undefined ? [f, span, y0] : [f, span, y0, option]);
cases.push([rhs[0][0], [0, 1], 'x'], [rhs[0][0], [0], 1]);

describe('solveODE oracle (#2669)', () => {
  it('compat matches mathjs 15.3.0 in every case', () => {
    const compat = create(all);
    const solve: Solve = compat.solveODE;
    const oracle = oracleSolve();
    expect(cases.length).toBe(302);
    for (const args of cases) expect(trace(solve, args)).toBe(trace(oracle, args));
  });

  it('native differs by design (step control, maxIter, method list)', () => {
    const native: Solve = nativeSolveODE;
    const oracle = oracleSolve();
    const differing = cases.filter((args) => trace(native, args) !== trace(oracle, args));
    expect(differing.length).toBe(225);
    const f = rhs[0][0];
    expect(trace(native, [f, [0, 1], 1, { method: 'foo' }])).toContain('"ROSENBROCK"');
    expect(trace(oracle, [f, [0, 1], 1, { maxIter: 3 }])).not.toMatch(/^ERR/);
    expect(trace(native, [f, [0, 1], 1, { maxIter: 3 }])).toMatch(/^ERR Error: solveODE RK45/);
  });
});
