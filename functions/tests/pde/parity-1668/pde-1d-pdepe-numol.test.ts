/**
 * Parity tests for issue #1668 (part 1/2): 1-D PDE/PDAE solvers
 * `pdepe` (m = 0, 1, 2 symmetry, coupled parabolic-elliptic systems, Robin BCs),
 * `pdeval` (Skeel-Berzins solution and derivative interpolation),
 * `numol` (Mathcad Method of Lines with coupled algebraic PAEs & Robin BCs),
 * and `pdesolve` (parabolic + hyperbolic wave equation + callable evaluators).
 *
 * Pinned numerical references from `gen_pde_reference.py`
 * (NumPy 2.5.5, SciPy 1.18.1, SymPy 1.14.0).
 */

import { describe, it, expect } from 'vitest';
import { numol, pdepe, pdesolve, pdeval } from '../../../src/index.js';

describe('MATLAB pdepe and pdeval (m = 0, 1, 2 symmetry + coupled systems)', () => {
  it('solves m=0 slab heat equation with Robin BC matching SciPy brentq eigenvalue', () => {
    // u_t = u_xx on [0, 1], u(0,t)=0, u_x(1,t) + u(1,t) = 0
    // Pinned SciPy 1.18.1 reference: lam = 2.028757838110434, t = 0.1
    // u(0.5, 0.1) = 0.5626474225613293, u(1.0, 0.1) = 0.5943215758702391
    const lam = 2.028757838110434;
    const xmesh = Array.from({ length: 41 }, (_, i) => i / 40);
    const tspan = [0, 0.05, 0.1];

    const res = pdepe(
      0,
      (_x, _t, _u, dudx) => [1, dudx[0], 0],
      (x) => Math.sin(lam * x),
      (_xl, ul, _xr, ur) => [ul[0], 0, ur[0], 1], // pl=u(0), ql=0; pr=u(1), qr=1 => u + u_x = 0!
      xmesh,
      tspan
    );

    const sol = res.sol as number[][];
    const uFinal = sol[2];
    expect(uFinal[20]).toBeCloseTo(0.5626474225613293, 3);
    expect(uFinal[40]).toBeCloseTo(0.5943215758702391, 3);

    // Check pdeval at interior point x = 0.5
    const ev = pdeval(0, res.x, uFinal, [0.5, 0.25]);
    expect(ev.uout[0]).toBeCloseTo(0.5626474225613293, 3);
    const exactDuMid = lam * Math.cos(lam * 0.5) * Math.exp(-(lam * lam) * 0.1);
    expect(ev.duoutdx[0]).toBeCloseTo(exactDuMid, 2);
  });

  it('solves m=1 cylindrical heat diffusion on [0, 1] (singular origin) matching SciPy J0 Bessel decay', () => {
    // u_t = (1/r)(r u_r)_r, u(r,0) = J_0(j_{0,1} r), u(1,t) = 0
    // Pinned SciPy 1.18.1 reference at t = 0.05, r = [0, 0.25, 0.5, 0.75, 1.0]:
    const j01 = 2.4048255576957724;
    const rRef = [0.0, 0.25, 0.5, 0.75, 1.0];
    const expected = [
      0.748892898648939, 0.6827347073845998, 0.5017056241192589, 0.2530372025457403, 0.0,
    ];
    // Accurate J0 series for IC evaluation (valid on [0, 3])
    const besselJ0 = (z: number): number => {
      let sum = 1;
      let term = 1;
      const z2 = (z * z) / 4;
      for (let k = 1; k <= 20; k++) {
        term = (-term * z2) / (k * k);
        sum += term;
      }
      return sum;
    };

    const xmesh = Array.from({ length: 41 }, (_, i) => i / 40);
    const res = pdepe(
      1,
      (_x, _t, _u, dudx) => [1, dudx[0], 0],
      (r) => besselJ0(j01 * r),
      (_xl, _ul, _xr, ur) => [0, 1, ur[0], 0],
      xmesh,
      [0, 0.05]
    );
    const uFinal = (res.sol as number[][])[1];
    const ev = pdeval(1, res.x, uFinal, rRef);
    for (let i = 0; i < rRef.length; i++) {
      expect(ev.uout[i]).toBeCloseTo(expected[i], 2);
    }
    expect(ev.duoutdx[0]).toBeCloseTo(0, 10); // Regular symmetry at r = 0
  });

  it('reproduces m=1 steady annulus ln(r) and m=2 steady spherical shell 1/r with exact pdeval derivatives', () => {
    // Cylindrical steady state: (r u_r)_r = 0 on [1, 2], u(1)=0, u(2)=100
    // Pinned reference: annulusU & annulusDu at [1, 1.25, 1.5, 1.75, 2]
    const rGrid = [1.0, 1.25, 1.5, 1.75, 2.0];
    const annU = [0.0, 32.19280948873624, 58.496250072115615, 80.73549220576041, 100.0];
    const annDu = [
      144.26950408889635, 115.41560327111708, 96.17966939259757, 82.43971662222648,
      72.13475204444818,
    ];

    const resAnn = pdepe(
      1,
      (_x, _t, _u, dudx) => [0, dudx[0], 0], // Pure elliptic (c = 0)!
      (r) => 100 * (r - 1),
      (_xl, ul, _xr, ur) => [ul[0], 0, ur[0] - 100, 0],
      rGrid,
      [0, 1]
    );
    const uAnn = (resAnn.sol as number[][])[1];
    for (let i = 0; i < rGrid.length; i++) {
      expect(uAnn[i]).toBeCloseTo(annU[i], 9);
    }
    const evAnn = pdeval(1, rGrid, uAnn, rGrid);
    for (let i = 0; i < rGrid.length; i++) {
      expect(evAnn.duoutdx[i]).toBeCloseTo(annDu[i], 8);
    }

    // Spherical steady state: (r^2 u_r)_r = 0 on [1, 2], u(1)=0, u(2)=100 => u(r) = 200*(1 - 1/r)
    const shU = [0.0, 40.0, 66.66666666666667, 85.71428571428572, 100.0];
    const shDu = [200.0, 128.0, 88.88888888888889, 65.3061224489796, 50.0];

    const resSph = pdepe(
      2,
      (_x, _t, _u, dudx) => [0, dudx[0], 0],
      (r) => 100 * (r - 1),
      (_xl, ul, _xr, ur) => [ul[0], 0, ur[0] - 100, 0],
      rGrid,
      [0, 1]
    );
    const uSph = (resSph.sol as number[][])[1];
    for (let i = 0; i < rGrid.length; i++) {
      expect(uSph[i]).toBeCloseTo(shU[i], 9);
    }
    const evSph = pdeval(2, rGrid, uSph, rGrid);
    for (let i = 0; i < rGrid.length; i++) {
      expect(evSph.duoutdx[i]).toBeCloseTo(shDu[i], 8);
    }
  });

  it('solves m=2 spherical transient heat diffusion on [0, 1] and coupled N=2 parabolic-elliptic system', () => {
    // Spherical transient u_t = (1/r^2)(r^2 u_r)_r, u(r,0) = sin(pi r)/(pi r), u(1,t) = 0
    // Pinned reference at t = 0.05:
    const rRef = [0.0, 0.25, 0.5, 0.75, 1.0];
    const expected = [
      0.6104980252657972, 0.5496413331284904, 0.3886551138755698, 0.18321377770949682, 0.0,
    ];
    const xmesh = Array.from({ length: 41 }, (_, i) => i / 40);
    const res = pdepe(
      2,
      (_x, _t, _u, dudx) => [1, dudx[0], 0],
      (r) => (r === 0 ? 1 : Math.sin(Math.PI * r) / (Math.PI * r)),
      (_xl, _ul, _xr, ur) => [0, 1, ur[0], 0],
      xmesh,
      [0, 0.05]
    );
    const uFinal = (res.sol as number[][])[1];
    const ev = pdeval(2, res.x, uFinal, rRef);
    for (let i = 0; i < rRef.length; i++) {
      expect(ev.uout[i]).toBeCloseTo(expected[i], 2);
    }

    // Coupled N = 2 parabolic-elliptic system on [0, 1]:
    // Eq 1 (parabolic, c=1): u_t = u_xx
    // Eq 2 (elliptic,  c=0): 0 = v_xx - v + u  (steady Helmholtz driven by u(x,t))
    // With u(x,0) = sin(pi x), u = e^{-pi^2 t} sin(pi x), v = (1 / (pi^2 + 1)) u!
    const xC = Array.from({ length: 21 }, (_, i) => i / 20);
    const sys = pdepe(
      0,
      (_x, _t, u, dudx) => [
        [1, 0],
        [dudx[0], dudx[1]],
        [0, u[0] - u[1]],
      ],
      (x) => [Math.sin(Math.PI * x), Math.sin(Math.PI * x) / (Math.PI * Math.PI + 1)],
      (_xl, ul, _xr, ur) => [
        [ul[0], ul[1]],
        [0, 0],
        [ur[0], ur[1]],
        [0, 0],
      ],
      xC,
      [0, 0.1]
    );
    expect(sys.numEquations).toBe(2);
    const uMid = sys.u[1][10][0];
    const vMid = sys.u[1][10][1];
    const uExact = Math.exp(-Math.PI * Math.PI * 0.1);
    const vExact = uExact / (Math.PI * Math.PI + 1);
    expect(uMid).toBeCloseTo(uExact, 2);
    expect(vMid).toBeCloseTo(vExact, 2);
  });
});

describe('Mathcad numol and pdesolve (Robin BCs, algebraic PAE, hyperbolic wave)', () => {
  it('solves coupled PDE + algebraic PAE via numol (options and positional forms)', () => {
    // PDE: u_t = u_xx + v - 2*u, PAE: 0 = v - 2*u => exact u = exp(-pi^2 t) sin(pi x), v = 2u
    const res = numol({
      xEndpts: [0, 1],
      xPts: 25,
      tEndpts: [0, 0.1],
      tPts: 6,
      numPDE: 1,
      numPAE: 1,
      pdeFn: (_x, _t, u, _ux, uxx) => [uxx[0] + u[1] - 2 * u[0], u[1] - 2 * u[0]],
      bcLeft: { type: 'dirichlet', value: 0 },
      bcRight: { type: 'dirichlet', value: 0 },
      icFn: (x) => {
        const s = Math.sin(Math.PI * x);
        return [s, 2 * s];
      },
    });
    expect(res.numPDE).toBe(1);
    expect(res.numPAE).toBe(1);
    const uMid = res.components[0][5][12];
    const vMid = res.components[1][5][12];
    const uExact = Math.exp(-Math.PI * Math.PI * 0.1);
    expect(uMid).toBeCloseTo(uExact, 2);
    expect(vMid).toBeCloseTo(2 * uExact, 2);

    // Also test positional Mathcad call with Robin BC
    const lam = 2.028757838110434;
    const pos = numol(
      [0, 1],
      25,
      [0, 0.1],
      5,
      1,
      0,
      (_x, _t, _u, _ux, uxx) => uxx[0],
      { type: 'dirichlet', value: 0 },
      { type: 'robin', alpha: 1, beta: 1, value: 0 },
      (x) => Math.sin(lam * x)
    );
    expect(pos.u[4][12]).toBeCloseTo(0.5626474225613293, 2);
  });

  it('solves 1-D hyperbolic wave equation u_tt = 4 u_xx via pdesolve matching exact cos(2*pi*t)*sin(pi*x)', () => {
    // Pinned from gen_pde_reference.py at t = [0, 0.125, 0.25, 0.375, 0.5]
    const expected = [1.0, 0.7071067811865476, 0.0, -0.7071067811865475, -1.0];
    const sol = pdesolve({
      xEndpts: [0, 1],
      tEndpts: [0, 0.5],
      xPts: 33,
      tPts: 21,
      order: 2,
      pde: (_x, _t, _u, _ux, uxx) => 4 * uxx[0],
      bcLeft: { type: 'dirichlet', value: 0 },
      bcRight: { type: 'dirichlet', value: 0 },
      u0: (x) => Math.sin(Math.PI * x),
      ut0: () => 0,
    });

    const times = [0.0, 0.125, 0.25, 0.375, 0.5];
    for (let i = 0; i < times.length; i++) {
      expect(sol.evaluate(0.5, times[i])).toBeCloseTo(expected[i], 1);
      expect(sol.functions[0](0.5, times[i])).toBeCloseTo(expected[i], 1);
    }
    // Spatial derivative at x = 0, t = 0 is pi
    expect(sol.ux(0.01, 0.0)).toBeCloseTo(Math.PI, 1);
    // Out-of-domain and NaN queries return NaN
    expect(sol.evaluate(NaN, 0.1)).toBeNaN();
    expect(sol.evaluate(2.0, 0.1)).toBeNaN();
  });
});
