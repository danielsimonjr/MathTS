import { describe, it, expect } from 'vitest';
import { nelderMead, minimize } from '@danielsimonjr/mathts-functions';

/**
 * Parity pins for Sprint 2R Nelder–Mead consolidation: `minimize` delegates to
 * `nelderMead` with absolute step/tolerance; relative defaults stay on `nelderMead`.
 */
describe('nelderMead / minimize parity', () => {
  const quadAt3 = (x: number[]) => (x[0] - 3) ** 2;

  it('minimize reaches the analytic minimum at x=3 with absolute step', () => {
    const x = minimize(quadAt3, [0], { step: 1 });
    expect(x[0]).toBeCloseTo(3, 2);
  });

  it('nelderMead with absolute rules matches minimize on the same objective', () => {
    const viaMinimize = minimize(quadAt3, [0], { step: 1 });
    const viaNm = nelderMead(quadAt3, [0], {
      step: 1,
      stepRule: 'absolute',
      tolRule: 'absolute',
      maxIter: 1000,
    }).x;
    expect(viaMinimize[0]).toBeCloseTo(3, 2);
    expect(viaNm[0]).toBeCloseTo(3, 2);
  });

  it('nelderMead relative defaults still minimize Rosenbrock toward (1,1)', () => {
    const r = nelderMead((v) => (1 - v[0]) ** 2 + 100 * (v[1] - v[0] ** 2) ** 2, [-1.2, 1], {
      tol: 1e-10,
      maxIter: 5000,
    });
    expect(r.x[0]).toBeCloseTo(1, 3);
    expect(r.x[1]).toBeCloseTo(1, 3);
    expect(r.fx).toBeLessThan(1e-8);
  });
});

describe('nelderMead / minimize on 1-D problems (#2672)', () => {
  const quadAt3 = (x: number[]) => (x[0] - 3) ** 2;
  it('nelderMead reaches x = 3 with the relative defaults', () => {
    const r = nelderMead(quadAt3, [0]);
    expect(r.x[0]).toBeCloseTo(3, 5);
    expect(r.fx).toBeLessThan(1e-9);
    expect(r.converged).toBe(true);
  });

  it('nelderMead reaches x = 3 with absolute step and tolerance rules', () => {
    const r = nelderMead(quadAt3, [0], { tolRule: 'absolute', stepRule: 'absolute' });
    expect(r.x[0]).toBeCloseTo(3, 5);
    expect(r.fx).toBeLessThan(1e-9);
    expect(r.converged).toBe(true);
  });

  it('nelderMead reaches x = 3 from x0 = 1 and with step 0.1', () => {
    expect(nelderMead(quadAt3, [1]).x[0]).toBeCloseTo(3, 5);
    expect(nelderMead(quadAt3, [0], { step: 0.1 }).x[0]).toBeCloseTo(3, 5);
  });

  it('nelderMead converges on a 1-D problem whose minimum is at a flat spot of f only by symmetry', () => {
    // |x - 2| has equal values at vertices symmetric about 2; the simplex must still shrink.
    const r = nelderMead((x) => Math.abs(x[0] - 2), [0]);
    expect(r.x[0]).toBeCloseTo(2, 4);
    expect(r.converged).toBe(true);
  });

  it('minimize reaches x = 3 in 1-D, also with step 1', () => {
    expect(minimize(quadAt3, [0])[0]).toBeCloseTo(3, 5);
    expect(minimize(quadAt3, [0], { step: 1 })[0]).toBeCloseTo(3, 5);
  });

  it('reports converged: false when maxIter runs out', () => {
    const r = nelderMead(quadAt3, [0], { maxIter: 3 });
    expect(r.converged).toBe(false);
    expect(r.iterations).toBe(3);
  });

  it('still converges on the 2-D quadratic', () => {
    const x = minimize((v) => (v[0] - 3) ** 2 + (v[1] + 1) ** 2, [0, 0]);
    expect(x[0]).toBeCloseTo(3, 5);
    expect(x[1]).toBeCloseTo(-1, 5);
  });
});
