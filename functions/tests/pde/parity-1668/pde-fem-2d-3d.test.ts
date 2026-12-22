/**
 * Parity tests for issue #1668 (part 1/2): 2-D and 3-D FEM assembly, stationary
 * elliptic, anisotropic, Robin, Periodic, transient parabolic & hyperbolic,
 * eigenvalue (`solvepdeeig`), adaptive refinement (`adaptmesh`), interpolation,
 * and gradient/flux evaluation.
 *
 * Reference values pinned from `gen_pde_reference.py`
 * (NumPy 2.5.5, SciPy 1.18.1, SymPy 1.14.0).
 */

import { describe, it, expect } from 'vitest';
import {
  EigenResults,
  PDEInterpolant,
  PDEModel,
  StationaryResults,
  TimeDependentResults,
  adaptmesh,
  applyBoundaryCondition,
  assembleFEMatrices,
  createPDEResults,
  createpde,
  decsg,
  evaluateCGradient,
  evaluateGradient,
  evaluateSolution,
  fegeometry,
  findBoundaryConditions,
  findCoefficients,
  findInitialConditions,
  generateMesh,
  geometryFromEdges,
  interpolateSolution,
  pdeInterpolant,
  setInitialConditions,
  solvepde,
  solvepdeeig,
  specifyCoefficients,
} from '../../../src/index.js';

describe('2-D FEM assembly, stationary elliptic, interpolation, and gradients', () => {
  it('reproduces linear field u(x,y) = 3x - 2y + 5 to machine precision on P1 mesh', () => {
    const model = createpde(1);
    expect(model).toBeInstanceOf(PDEModel);
    const { dl } = decsg([3, 4, 0, 1, 1, 0, 0, 0, 1, 1]);
    geometryFromEdges(model, dl);
    specifyCoefficients(model, { m: 0, d: 0, c: 1, a: 0, f: 0 });
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [1, 2, 3, 4], {
      u: (loc) => 3 * loc.x - 2 * loc.y + 5,
    });
    generateMesh(model, { Hmax: 0.25, GeometricOrder: 'linear' });

    // Query API checks
    expect(findCoefficients(model, 'Face', 1)?.c).toBe(1);
    expect(findBoundaryConditions(model, 'Edge', 2).length).toBe(1);

    // Check assembleFEMatrices in all 3 modes
    const femNone = assembleFEMatrices(model, 'none');
    expect(femNone.K.rows).toBe(model.Mesh!.NumNodes);
    expect(femNone.Kc).toBeUndefined();
    const femNull = assembleFEMatrices(model, 'nullspace');
    expect(femNull.Kc).toBeDefined();
    expect(femNull.B).toBeDefined();
    const femPen = assembleFEMatrices(model, 'stiff-spring');
    expect(femPen.Kc!.rows).toBe(model.Mesh!.NumNodes);

    const res = solvepde(model) as StationaryResults;
    expect(res).toBeInstanceOf(StationaryResults);
    const uq = interpolateSolution(res, [0.25, 0.5, 0.73], [0.25, 0.5, 0.41]) as number[];
    expect(uq[0]).toBeCloseTo(3 * 0.25 - 2 * 0.25 + 5, 11);
    expect(uq[1]).toBeCloseTo(3 * 0.5 - 2 * 0.5 + 5, 11);
    expect(uq[2]).toBeCloseTo(3 * 0.73 - 2 * 0.41 + 5, 11);
    // Out-of-domain query returns NaN
    expect(interpolateSolution(res, 2.0, 0.5)).toBeNaN();

    // Exact gradient everywhere: (3, -2)
    const grad = evaluateGradient(res, [0.3, 0.7], [0.4, 0.6]);
    expect(grad.ux[0]).toBeCloseTo(3, 11);
    expect(grad.uy[0]).toBeCloseTo(-2, 11);
    expect(grad.ux[1]).toBeCloseTo(3, 11);
    expect(grad.uy[1]).toBeCloseTo(-2, 11);

    // Reusable pdeInterpolant + evaluateSolution
    const interp = pdeInterpolant(model.Mesh!, res.NodalSolution as number[]);
    expect(interp).toBeInstanceOf(PDEInterpolant);
    expect(evaluateSolution(interp, 0.4, 0.6)).toBeCloseTo(3 * 0.4 - 2 * 0.6 + 5, 11);
    expect(evaluateSolution(res, 0.4, 0.6)).toBeCloseTo(3 * 0.4 - 2 * 0.6 + 5, 11);
  });

  it('reproduces quadratic field u(x,y) = x^2 + 2y^2 to machine precision on P2 quadratic mesh', () => {
    const model = createpde(1);
    model.setGeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    // -div(grad(x^2 + 2y^2)) = -(2 + 4) = -6
    specifyCoefficients(model, { m: 0, d: 0, c: 1, a: 0, f: -6 });
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [1, 2, 3, 4], {
      u: (loc) => loc.x * loc.x + 2 * loc.y * loc.y,
    });
    generateMesh(model, { Hmax: 0.34, GeometricOrder: 'quadratic' });

    const res = model.solve() as StationaryResults;
    expect(res.evaluate(0.3, 0.7)).toBeCloseTo(0.09 + 2 * 0.49, 10);
    const g = res.evaluateGradient(0.3, 0.7);
    expect(g.ux[0]).toBeCloseTo(0.6, 10);
    expect(g.uy[0]).toBeCloseTo(2.8, 10);
  });

  it('solves 2-D anisotropic diffusion tensor matching SymPy-derived source and c*grad(u) flux', () => {
    // Pinned SymPy 1.14.0 reference from gen_pde_reference.py:
    // C = [[2, 0.5], [0.5, 3]], u = sin(pi x) sin(pi y)
    // f = pi^2 * (2*cos(pi*(x - y)) - 3*cos(pi*(x + y)))
    const model = createpde(1);
    model.setGeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    const C = [
      [2, 0.5],
      [0.5, 3],
    ];
    specifyCoefficients(model, {
      m: 0,
      d: 0,
      c: C,
      a: 0,
      f: (loc) =>
        Math.PI *
        Math.PI *
        (2 * Math.cos(Math.PI * (loc.x - loc.y)) - 3 * Math.cos(Math.PI * (loc.x + loc.y))),
    });
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    generateMesh(model, { Hmax: 0.125, GeometricOrder: 'quadratic' });

    const res = solvepde(model) as StationaryResults;
    // Pinned samples from gen_pde_reference.py (exact SciPy P2 FEM on 8x8 mesh: error ~ 5.1e-4)
    expect(Math.abs((interpolateSolution(res, 0.5, 0.5) as number) - 1.0)).toBeLessThan(1e-3);
    expect(Math.abs((interpolateSolution(res, 0.25, 0.25) as number) - 0.5)).toBeLessThan(1e-3);
    expect(
      Math.abs((interpolateSolution(res, 0.3, 0.7) as number) - 0.6545084971874737)
    ).toBeLessThan(1e-3);

    const cgrad = evaluateCGradient(res, [0.25, 0.75], [0.25, 0.25]);
    expect(Math.abs(cgrad.ux[0] - 3.9269908169872414) / 3.9269908169872414).toBeLessThan(0.04);
    expect(Math.abs(cgrad.uy[0] - 5.497787143782138) / 5.497787143782138).toBeLessThan(0.04);
    expect(Math.abs(cgrad.ux[1] - -2.356194490192345) / 2.356194490192345).toBeLessThan(0.04);
    expect(Math.abs(cgrad.uy[1] - 3.9269908169872414) / 3.9269908169872414).toBeLessThan(0.04);
  });

  it('enforces Robin and Periodic boundary conditions accurately', () => {
    // Robin BC: u(x,y) = 1 + 2x on [0,1]^2 => -div(grad u) = 0,
    // left edge (x=0, edge 4): Dirichlet u = 1
    // right edge (x=1, edge 2, outward normal +x): du/dn + 3*u = 2 + 3*3 = 11
    // top/bottom (edges 1,3): natural homogeneous Neumann du/dn = 0
    const mRobin = createpde(1);
    mRobin.setGeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    specifyCoefficients(mRobin, { m: 0, d: 0, c: 1, a: 0, f: 0 });
    applyBoundaryCondition(mRobin, 'dirichlet', 'Edge', 4, { u: 1 });
    applyBoundaryCondition(mRobin, 'neumann', 'Edge', 2, { g: 11, q: 3 });
    generateMesh(mRobin, { Hmax: 0.25 });
    const rRobin = solvepde(mRobin) as StationaryResults;
    expect(interpolateSolution(rRobin, 0.5, 0.5)).toBeCloseTo(2.0, 10);
    expect(interpolateSolution(rRobin, 1.0, 0.5)).toBeCloseTo(3.0, 10);

    // Periodic BC in x on [0,1]^2: u = cos(2*pi*x) * sin(pi*y), -Lap(u) = 5*pi^2*u
    const mPer = createpde(1);
    mPer.setGeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    specifyCoefficients(mPer, {
      m: 0,
      d: 0,
      c: 1,
      a: 0,
      f: (loc) => 5 * Math.PI * Math.PI * Math.cos(2 * Math.PI * loc.x) * Math.sin(Math.PI * loc.y),
    });
    applyBoundaryCondition(mPer, 'dirichlet', 'Edge', [1, 3], { u: 0 });
    applyBoundaryCondition(mPer, 'periodic', 'Edge', 2, {
      MasterRegionID: 4,
      PeriodicMap: (p) => [p[0] - 1, p[1]],
    });
    generateMesh(mPer, { Hmax: 0.125 });
    const rPer = solvepde(mPer) as StationaryResults;
    const uLeft = interpolateSolution(rPer, 0.0, 0.5) as number;
    const uRight = interpolateSolution(rPer, 1.0, 0.5) as number;
    expect(Math.abs(uLeft - uRight)).toBeLessThan(1e-11);
    expect(uLeft).toBeCloseTo(1.0, 1);
    expect(interpolateSolution(rPer, 0.5, 0.5)).toBeCloseTo(-1.0, 1);
  });
});

describe('2-D Transient parabolic, hyperbolic, eigenvalue, and adaptmesh', () => {
  it('solves 2-D transient heat equation matching exact exponential decay', () => {
    // Pinned from gen_pde_reference.py: exp(-2*pi^2*t) at t=[0, 0.02, 0.05, 0.1]
    const expected = [1.0, 0.6738254512314336, 0.37270783885343794, 0.13891113314280026];
    const times = [0.0, 0.02, 0.05, 0.1];

    const model = createpde(1);
    model.setGeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    specifyCoefficients(model, { m: 0, d: 1, c: 1, a: 0, f: 0 });
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    setInitialConditions(model, (loc) => Math.sin(Math.PI * loc.x) * Math.sin(Math.PI * loc.y));
    expect(findInitialConditions(model)).toBeDefined();
    generateMesh(model, { Hmax: 0.2, GeometricOrder: 'quadratic' });

    const res = solvepde(model, times) as TimeDependentResults;
    expect(res).toBeInstanceOf(TimeDependentResults);
    expect(res.SolutionTimes).toEqual(times);
    for (let k = 0; k < times.length; k++) {
      const val = res.interpolateSolution(0.5, 0.5, 1, k + 1) as number;
      expect(val).toBeCloseTo(expected[k], 2);
    }

    // Warm-start setInitialConditions from TimeDependentResults
    const model2 = model.clone();
    setInitialConditions(model2, res);
    expect(findInitialConditions(model2)).toBeDefined();
  });

  it('solves 2-D hyperbolic wave equation matching exact cos(sqrt(2)*pi*t)', () => {
    // Pinned from gen_pde_reference.py at t=[0, 0.1, 0.2, 0.3, 0.5]
    const times = [0.0, 0.1, 0.2, 0.3, 0.5];
    const expected = [
      1.0, 0.9029167963079644, 0.6305174821100763, 0.23569285361802453, -0.6056998670788134,
    ];

    const model = createpde(1);
    model.setGeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    specifyCoefficients(model, { m: 1, d: 0, c: 1, a: 0, f: 0 });
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    setInitialConditions(model, (loc) => Math.sin(Math.PI * loc.x) * Math.sin(Math.PI * loc.y), 0);
    generateMesh(model, { Hmax: 0.125 });

    const res = solvepde(model, times) as TimeDependentResults;
    for (let k = 0; k < times.length; k++) {
      const val = res.interpolateSolution(0.5, 0.5, 1, k + 1) as number;
      expect(val).toBeCloseTo(expected[k], 1);
    }
  });

  it('computes 2-D unit square and unit disk Laplacian eigenvalues via solvepdeeig', () => {
    // Unit square pinned eigenvalues: [2, 5, 5, 8] * pi^2
    const sqRef = [19.739208802178716, 49.34802200544679, 49.34802200544679, 78.95683520871486];
    const mSq = createpde(1);
    mSq.setGeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    specifyCoefficients(mSq, { m: 0, d: 1, c: 1, a: 0, f: 0 });
    applyBoundaryCondition(mSq, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    generateMesh(mSq, { Hmax: 0.125, GeometricOrder: 'quadratic' });

    const eigSq = solvepdeeig(mSq, [0, 85]);
    expect(eigSq).toBeInstanceOf(EigenResults);
    expect(eigSq.Eigenvalues.length).toBe(4);
    expect(Math.abs(eigSq.Eigenvalues[0] - sqRef[0]) / sqRef[0]).toBeLessThan(5e-4);
    for (let i = 0; i < 4; i++) {
      expect(Math.abs(eigSq.Eigenvalues[i] - sqRef[i]) / sqRef[i]).toBeLessThan(4e-3);
    }
    expect(Number.isFinite(eigSq.interpolateSolution(0.5, 0.5, 1, 1) as number)).toBe(true);

    // Unit disk lowest eigenvalue j_{0,1}^2 = 5.783185962946783 (SciPy 1.18.1 jn_zeros)
    const mDisk = createpde(1);
    mDisk.setGeometry({ shape: 'circle', radius: 1 });
    specifyCoefficients(mDisk, { m: 0, d: 1, c: 1, a: 0, f: 0 });
    applyBoundaryCondition(mDisk, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    generateMesh(mDisk, { Hmax: 0.25, GeometricOrder: 'linear' });
    const eigDisk = solvepdeeig(mDisk, [0, 20]);
    expect(eigDisk.Eigenvalues.length).toBeGreaterThanOrEqual(3);
    expect(Math.abs(eigDisk.Eigenvalues[0] - 5.783185962946783) / 5.783185962946783).toBeLessThan(
      0.05
    );
    expect(Math.abs(eigDisk.Eigenvalues[1] - 14.681970642123895) / 14.681970642123895).toBeLessThan(
      0.06
    );
  });

  it('adaptively refines a 2-D Poisson mesh via adaptmesh and reduces solution error', () => {
    const rect = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    const coarse = createpde(1);
    coarse.Geometry = rect;
    specifyCoefficients(coarse, {
      m: 0,
      d: 0,
      c: 1,
      a: 0,
      f: (loc) => 2 * Math.PI * Math.PI * Math.sin(Math.PI * loc.x) * Math.sin(Math.PI * loc.y),
    });
    applyBoundaryCondition(coarse, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    generateMesh(coarse, { Hmax: 0.5 });
    const rCoarse = solvepde(coarse) as StationaryResults;
    const gridL2Error = (res: StationaryResults): number => {
      let sumSq = 0;
      let count = 0;
      for (let i = 1; i <= 9; i++) {
        for (let j = 1; j <= 9; j++) {
          const x = i / 10;
          const y = j / 10;
          const exact = Math.sin(Math.PI * x) * Math.sin(Math.PI * y);
          const diff = (res.interpolateSolution(x, y) as number) - exact;
          sumSq += diff * diff;
          count++;
        }
      }
      return Math.sqrt(sumSq / count);
    };
    const l2Coarse = gridL2Error(rCoarse);

    const adapted = adaptmesh(coarse, {
      Ngen: 4,
      MaxTriangles: 400,
      Tolerance: 1e-4,
      MarkFraction: 0.7,
    });
    expect(adapted.iterations).toBeGreaterThanOrEqual(2);
    expect(adapted.mesh.NumElements).toBeGreaterThan(coarse.Mesh!.NumElements);
    const l2Adapted = gridL2Error(adapted.results);
    expect(l2Adapted).toBeLessThan(l2Coarse * 0.4);
    expect(Math.abs((adapted.results.interpolateSolution(0.5, 0.5) as number) - 1.0)).toBeLessThan(
      0.025
    );
  });
});

describe('3-D FEM stationary Poisson, eigenvalues, and createPDEResults', () => {
  it('reproduces 3-D linear harmonic field u = 2x - 3y + 4z + 1 to machine precision on 3-D tets', () => {
    const model = createpde(1);
    model.setGeometry({ shape: 'cuboid', x: [0, 1], y: [0, 1], z: [0, 1] });
    specifyCoefficients(model, { m: 0, d: 0, c: 1, a: 0, f: 0 });
    applyBoundaryCondition(model, 'dirichlet', 'Face', [1, 2, 3, 4, 5, 6], {
      u: (loc) => 2 * loc.x - 3 * loc.y + 4 * (loc.z ?? 0) + 1,
    });
    generateMesh(model, { Hmax: 0.5 });

    const res = solvepde(model) as StationaryResults;
    const val = res.interpolateSolution(0.3, 0.6, 0.8) as number;
    expect(val).toBeCloseTo(2 * 0.3 - 3 * 0.6 + 4 * 0.8 + 1, 10);
    const g = res.evaluateGradient(0.3, 0.6, 0.8);
    expect(g.ux[0]).toBeCloseTo(2, 10);
    expect(g.uy[0]).toBeCloseTo(-3, 10);
    expect(g.uz![0]).toBeCloseTo(4, 10);

    // createPDEResults round-trip
    const manual = createPDEResults(model, res.RawSolution);
    expect(manual).toBeInstanceOf(StationaryResults);
    expect(manual.interpolateSolution(0.5, 0.5, 0.5)).toBeCloseTo(2.5, 10);
  });

  it('computes 3-D unit cube lowest Laplacian eigenvalue 3*pi^2 accurately', () => {
    // Pinned from gen_pde_reference.py: 3*pi^2 = 29.608813203268074
    const model = createpde(1);
    model.setGeometry({ shape: 'cuboid', x: [0, 1], y: [0, 1], z: [0, 1] });
    specifyCoefficients(model, { m: 0, d: 1, c: 1, a: 0, f: 0 });
    applyBoundaryCondition(model, 'dirichlet', 'Face', [1, 2, 3, 4, 5, 6], { u: 0 });
    generateMesh(model, { Hmax: 0.34, GeometricOrder: 'quadratic' });

    const eig = model.solveEig([0, 45]);
    expect(eig.Eigenvalues.length).toBeGreaterThanOrEqual(1);
    expect(Math.abs(eig.Eigenvalues[0] - 29.608813203268074) / 29.608813203268074).toBeLessThan(
      0.03
    );
  });
});
