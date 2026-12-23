import { describe, it, expect } from 'vitest';
import { solveODE, stiffODESolver } from '../../../src/index.js';

const last = (sol: { t: number[]; y: number[][] }) => sol.y[sol.y.length - 1];

describe('stiffODESolver (routes to Rosenbrock)', () => {
  it("scalar stiff decay y'=-15y, y0=[1] over [0,1] → y(1)=e^-15", () => {
    const y = last(stiffODESolver((_t, y) => y.map((v) => -15 * v), [1], [0, 1]));
    expect(y[0]).toBeCloseTo(Math.exp(-15), 8);
  });
  it('stiff system diag(-1,-1000) → [e^-1, ~0], all finite (no null/NaN)', () => {
    const y = last(stiffODESolver((_t, y) => [-y[0], -1000 * y[1]], [0, 1], [1, 1]));
    expect(y[0]).toBeCloseTo(Math.exp(-1), 4);
    expect(Math.abs(y[1])).toBeLessThan(1e-6);
    expect(Number.isFinite(y[0]) && Number.isFinite(y[1])).toBe(true);
  });
});

describe('solveODE Stiffb and Stiffr (#1635)', () => {
  it("Stiffb integrates scalar stiff decay y'=-15y and diag(-1,-1000) accurately", () => {
    const sol1 = solveODE((_t: number, y: number[]) => [-15 * y[0]], [0, 1], [1], {
      method: 'Stiffb',
      tol: 1e-8,
    }) as { t: number[]; y: number[][] };
    expect(last(sol1)[0]).toBeCloseTo(Math.exp(-15), 8);

    const sol2 = solveODE((_t: number, y: number[]) => [-y[0], -1000 * y[1]], [0, 1], [1, 1], {
      method: 'Stiffb',
      tol: 1e-7,
    }) as { t: number[]; y: number[][] };
    expect(last(sol2)[0]).toBeCloseTo(Math.exp(-1), 6);
    expect(Math.abs(last(sol2)[1])).toBeLessThan(1e-7);
  });

  it('Stiffr matches Rosenbrock on stiff diag(-1,-1000)', () => {
    const solR = solveODE((_t: number, y: number[]) => [-y[0], -1000 * y[1]], [0, 1], [1, 1], {
      method: 'Rosenbrock',
      tol: 1e-6,
    }) as { t: number[]; y: number[][] };
    const solS = solveODE((_t: number, y: number[]) => [-y[0], -1000 * y[1]], [0, 1], [1, 1], {
      method: 'Stiffr',
      tol: 1e-6,
    }) as { t: number[]; y: number[][] };
    expect(solS.t).toEqual(solR.t);
    expect(solS.y).toEqual(solR.y);
  });
});
