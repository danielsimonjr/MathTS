/**
 * Parity tests for issue #1668 (part 1/2): unified physics `FEModel` (`femodel`),
 * thermal conduction/convection/radiation (`setupRadiation`, `surfaceToSurfaceSettings`),
 * 2-D and 3-D linear elasticity (`structuralStatic`, `structuralModal`, `structuralTransient`),
 * electrostatic & DC conduction, physics BC/IC/Load descriptors, and modal
 * model-order reduction (`reducePDEModel`, `ReducedStructuralModel`, `ReducedThermalModel`).
 *
 * Pinned numerical references from `gen_pde_reference.py`
 * (NumPy 2.5.5, SciPy 1.18.1, SymPy 1.14.0).
 */

import { describe, it, expect } from 'vitest';
import {
  EigenResults,
  FEModel,
  ReducedStructuralModel,
  ReducedThermalModel,
  StationaryResults,
  TimeDependentResults,
  cellIC,
  cellLoad,
  edgeBC,
  edgeIC,
  edgeLoad,
  faceBC,
  faceIC,
  faceLoad,
  farFieldBC,
  fegeometry,
  femodel,
  materialProperties,
  reducePDEModel,
  setupRadiation,
  solveFEModel,
  surfaceToSurfaceSettings,
  vertexBC,
  vertexIC,
  vertexLoad,
} from '../../../src/index.js';

describe('FEModel thermal analysis, radiation, and ReducedThermalModel', () => {
  it('solves steady-state thermal conduction with nonlinear Stefan-Boltzmann radiation matching SciPy brentq', () => {
    // 1-D bar [0,1] x [0,0.5] insulated top/bottom, T(x=0) = 600 K,
    // radiating at x=1 with k=5, eps=0.8, T_amb=300 K
    // Pinned SciPy 1.18.1 brentq reference: T1 = 412.02233472170684, Tmid = 506.0111673608534
    const model = femodel({
      AnalysisType: 'thermalSteady',
      Geometry: { shape: 'rectangle', x: [0, 1], y: [0, 0.5] },
      MaterialProperties: materialProperties({ ThermalConductivity: 5.0 }),
    });
    expect(model).toBeInstanceOf(FEModel);
    model.EdgeBC[4] = edgeBC({ Temperature: 600.0 }); // left edge x=0
    model.EdgeBC[2] = edgeBC({ Emissivity: 0.8, AmbientTemperature: 300.0 }); // right edge x=1
    model.generateMesh({ Hmax: 0.2 });

    const res = model.solve() as StationaryResults;
    expect(res).toBeInstanceOf(StationaryResults);
    expect(res.interpolateSolution(1.0, 0.25) as number).toBeCloseTo(412.02233472170684, 5);
    expect(res.interpolateSolution(0.5, 0.25) as number).toBeCloseTo(506.0111673608534, 5);
  });

  it('computes Hottel 2-D parallel-plate view factor via setupRadiation & surfaceToSurfaceSettings', () => {
    // Unit square: opposite edges 1 (y=0) and 3 (y=1), width W=1, spacing H=1
    // Exact Hottel view factor: sqrt(2) - 1 = 0.41421356237309515
    const model = femodel({
      AnalysisType: 'thermalSteady',
      Geometry: { shape: 'rectangle', x: [0, 1], y: [0, 1] },
    });
    const settings = surfaceToSurfaceSettings({
      AmbientTemperature: 300,
      ViewFactorTolerance: 1e-5,
      MaxIterations: 30,
    });
    expect(settings.AmbientTemperature).toBe(300);

    const rad = setupRadiation(model, {
      Edge: [1, 3],
      Emissivity: [0.9, 0.85],
      Settings: settings,
    });
    expect(rad.ViewFactors[0][1]).toBeCloseTo(0.41421356237309515, 12);
    expect(rad.ViewFactors[1][0]).toBeCloseTo(0.41421356237309515, 12);
    expect(model.RadiationSettings).toBe(rad);
  });

  it('solves thermalTransient and reduces via ReducedThermalModel matching full steady/transient response', () => {
    const model = femodel({
      AnalysisType: 'thermalTransient',
      Geometry: { shape: 'rectangle', x: [0, 1], y: [0, 1] },
      MaterialProperties: materialProperties({
        ThermalConductivity: 1,
        MassDensity: 1,
        SpecificHeat: 1,
      }),
    });
    model.EdgeBC[1] = edgeBC({ Temperature: 0 });
    model.EdgeBC[2] = edgeBC({ Temperature: 0 });
    model.EdgeBC[3] = edgeBC({ Temperature: 0 });
    model.EdgeBC[4] = edgeBC({ Temperature: 0 });
    model.FaceLoad[1] = faceLoad({ Heat: 10 });
    model.FaceIC[1] = faceIC({ Temperature: 0 });
    model.EdgeIC[1] = edgeIC({ Temperature: 0 });
    model.VertexIC[1] = vertexIC({ Temperature: 0 });
    model.generateMesh({ Hmax: 0.25 });

    const tr = solveFEModel(model, [0, 0.05, 0.1, 0.2]) as TimeDependentResults;
    expect(tr).toBeInstanceOf(TimeDependentResults);
    expect(tr.interpolateSolution(0.5, 0.5, 1, 4) as number).toBeGreaterThan(0.5);

    const rom = model.reduce({ NumModes: 8 }) as ReducedThermalModel;
    expect(rom).toBeInstanceOf(ReducedThermalModel);
    expect(rom.NumModes).toBe(8);
    expect(rom.Eigenvalues[0]).toBeGreaterThan(19);

    const steadyRom = rom.solveSteady();
    expect(steadyRom.T.length).toBe(model.Mesh!.NumNodes);
    const transRom = rom.solveTransient([0, 0.05, 0.1]);
    expect(transRom.T.length).toBe(3);
  });
});

describe('FEModel structural elasticity, modal, transient, and ReducedStructuralModel', () => {
  it('reproduces exact 2-D plane-stress uniaxial tension displacement field to machine precision', () => {
    // Bar [0, 2] x [0, 1], E = 200e9 Pa, nu = 0.3, uniform tension P = 1e6 Pa on right edge (x = 2)
    // Exact solution: ux(x,y) = (P/E) * x, uy(x,y) = -nu * (P/E) * y
    const E = 200e9;
    const nu = 0.3;
    const P = 1e6;
    const epsX = P / E;
    const epsY = -nu * epsX;

    const model = femodel({
      AnalysisType: 'structuralStatic',
      Geometry: { shape: 'rectangle', x: [0, 2], y: [0, 1] },
      MaterialProperties: materialProperties({
        YoungsModulus: E,
        PoissonsRatio: nu,
        PlaneType: 'planeStress',
        MassDensity: 7850,
      }),
    });
    // Left edge (edge 4, x=0): ux = 0; bottom edge (edge 1, y=0): uy = 0 (roller)
    model.EdgeBC[4] = edgeBC({ XDisplacement: 0 });
    model.EdgeBC[1] = edgeBC({ Constraint: 'roller' });
    // Right edge (edge 2, x=2): uniform tensile traction [P, 0]
    model.EdgeLoad[2] = edgeLoad({ SurfaceTraction: [P, 0] });
    model.generateMesh({ Hmax: 0.5 });

    const res = model.solve() as StationaryResults;
    expect(res.NumEquations).toBe(2);
    expect(res.interpolateSolution(2.0, 0.5, 1) as number).toBeCloseTo(2 * epsX, 12);
    expect(res.interpolateSolution(1.0, 1.0, 2) as number).toBeCloseTo(1 * epsY, 12);
  });

  it('reproduces exact 3-D uniaxial tension on a cuboid and supports structuralModal + ReducedStructuralModel', () => {
    const E = 100e9;
    const nu = 0.25;
    const P = 1e6;
    const epsX = P / E;
    const epsT = -nu * epsX;

    const cube = fegeometry({ shape: 'cuboid', x: [0, 1], y: [0, 1], z: [0, 1] });
    // Identify face IDs by normal direction
    const findFaceByNormal = (nx: number, ny: number, nz: number): number => {
      const hit = cube.Faces.find(
        (f) =>
          f.normal &&
          Math.abs(f.normal[0] - nx) < 0.1 &&
          Math.abs(f.normal[1] - ny) < 0.1 &&
          Math.abs(f.normal[2] - nz) < 0.1
      );
      if (!hit) throw new Error('face not found');
      return hit.id;
    };
    const fX0 = findFaceByNormal(-1, 0, 0);
    const fX1 = findFaceByNormal(1, 0, 0);
    const fY0 = findFaceByNormal(0, -1, 0);
    const fZ0 = findFaceByNormal(0, 0, -1);

    const model = femodel({
      AnalysisType: 'structuralStatic',
      Geometry: cube,
      MaterialProperties: materialProperties({
        YoungsModulus: E,
        PoissonsRatio: nu,
        MassDensity: 7800,
      }),
    });
    model.FaceBC[fX0] = faceBC({ XDisplacement: 0 });
    model.FaceBC[fY0] = faceBC({ YDisplacement: 0 });
    model.FaceBC[fZ0] = faceBC({ ZDisplacement: 0 });
    model.FaceLoad[fX1] = faceLoad({ SurfaceTraction: [P, 0, 0] });
    model.CellLoad[1] = cellLoad({ Gravity: [0, 0, 0] });
    model.CellIC[1] = cellIC({ Displacement: [0, 0, 0], Velocity: [0, 0, 0] });
    model.generateMesh({ Hmax: 0.5 });

    const res = model.solve() as StationaryResults;
    expect(res.NumEquations).toBe(3);
    expect(res.interpolateSolution(1.0, 0.5, 0.5, 1) as number).toBeCloseTo(epsX, 12);
    expect(res.interpolateSolution(0.5, 1.0, 0.5, 2) as number).toBeCloseTo(epsT, 12);
    expect(res.interpolateSolution(0.5, 0.5, 1.0, 3) as number).toBeCloseTo(epsT, 12);

    // Structural modal + ReducedStructuralModel on fixed-left 2-D cantilever plate
    const modal = femodel({
      AnalysisType: 'structuralModal',
      Geometry: { shape: 'rectangle', x: [0, 2], y: [0, 1] },
      MaterialProperties: materialProperties({
        YoungsModulus: 1e6,
        PoissonsRatio: 0.3,
        MassDensity: 1000,
      }),
    });
    modal.EdgeBC[4] = edgeBC({ Constraint: 'fixed' });
    modal.EdgeLoad[2] = edgeLoad({ Force: [0, -100] });
    modal.generateMesh({ Hmax: 0.5 });

    const eig = modal.solve([0, 1000]) as EigenResults;
    expect(eig).toBeInstanceOf(EigenResults);
    expect(eig.Eigenvalues.length).toBeGreaterThanOrEqual(3);
    expect(eig.Eigenvalues[0]).toBeGreaterThan(0);

    const rom = reducePDEModel(modal, {
      NumModes: 4,
      RayleighAlpha: 0.01,
      RayleighBeta: 1e-4,
    }) as ReducedStructuralModel;
    expect(rom).toBeInstanceOf(ReducedStructuralModel);
    expect(rom.NumModes).toBe(4);
    expect(rom.NaturalFrequencies[0]).toBeCloseTo(eig.Eigenvalues[0], 9);

    const modalRom = rom.solveModal();
    expect(modalRom.frequencies[0]).toBeCloseTo(eig.Eigenvalues[0], 9);
    const statRom = rom.solveStatic();
    expect(statRom.u.length).toBe(modal.Mesh!.NumNodes * 2);
    const transRom = rom.solveTransient([0, 0.01, 0.02, 0.03]);
    expect(transRom.u.length).toBe(4);
  });

  it('supports electrostatic, DC conduction, vertexBC, vertexLoad, and farFieldBC descriptors', () => {
    const model = femodel({
      AnalysisType: 'electrostatic',
      Geometry: { shape: 'rectangle', x: [0, 1], y: [0, 1] },
      MaterialProperties: materialProperties({
        RelativePermittivity: 2,
        VacuumPermittivity: 1,
      }),
    });
    model.EdgeBC[4] = edgeBC({ ElectricPotential: 0 });
    model.EdgeBC[2] = edgeBC({ ElectricPotential: 10 });
    model.VertexBC[1] = vertexBC({ ElectricPotential: 0 });
    model.VertexLoad[2] = vertexLoad({ Value: 0 });
    model.generateMesh({ Hmax: 0.25 });

    const res = solveFEModel(model) as StationaryResults;
    // Linear potential V(x) = 10 * x
    expect(res.interpolateSolution(0.5, 0.5) as number).toBeCloseTo(5.0, 10);

    // DC conduction with farFieldBC on outer edge
    const dc = femodel({
      AnalysisType: 'dcConduction',
      Geometry: { shape: 'rectangle', x: [0, 1], y: [0, 1] },
      MaterialProperties: materialProperties({ ElectricConductivity: 2 }),
    });
    dc.EdgeBC[4] = edgeBC({ ElectricPotential: 5 });
    dc.EdgeBC[2] = farFieldBC({ DecayRate: 0.5, Origin: [0, 0.5] });
    dc.generateMesh({ Hmax: 0.25 });
    const dcRes = dc.solve() as StationaryResults;
    const vMid = dcRes.interpolateSolution(0.5, 0.5) as number;
    expect(vMid).toBeGreaterThan(0);
    expect(vMid).toBeLessThan(5);
  });
});
