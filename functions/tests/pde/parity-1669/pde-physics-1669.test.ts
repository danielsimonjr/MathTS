/**
 * Symbolic rows of issue #1669: PDE terms, physics components and boundary values.
 * Each component is compiled into a model and solved.
 *
 * Expected solutions come from `gen_pde_1669_reference.py` (mpmath) or from the closed
 * form next to the test. Quadratic elements reproduce a quadratic solution to rounding;
 * the other bounds state the discretization error, which was measured.
 */

import { describe, expect, it } from 'vitest';
import {
  type EigenResults,
  LaplacianPDETerm,
  MagneticPDEComponent,
  MagnetostaticPDEComponent,
  MassImpermeableBoundaryValue,
  MassTransportPDEComponent,
  NeumannBoundaryUnitNormal,
  type PDEComponentDescriptor,
  type PDEModel,
  type PDENeumannDescriptor,
  PoissonPDEComponent,
  ReactionPDETerm,
  SchrodingerPDEComponent,
  SolidBoundaryLoadValue,
  SolidMechanicsPDEComponent,
  SourcePDETerm,
  type StationaryResults,
  type TimeDependentResults,
  WavePDEComponent,
  applyBoundaryCondition,
  createpde,
  generateMesh,
  setInitialConditions,
  solvepde,
  solvepdeeig,
  specifyCoefficients,
} from '../../../src/index.js';
import reference from './pde-1669-reference.json' with { type: 'json' };

const ref = reference.physics;
const { PI, sin, cos, exp } = Math;
const XY = ['x', 'y'];
const XYZ = ['x', 'y', 'z'];

// Edges of the rectangle and faces of the box
const [BOTTOM, RIGHT, TOP, LEFT] = [1, 2, 3, 4];
const [Z0, Z1, Y0, X1, Y1, X0] = [1, 2, 3, 4, 5, 6];

/** Call with arguments that the types reject. */
const callWith = (fn: (...args: never[]) => unknown, ...args: unknown[]): unknown =>
  (fn as (...a: unknown[]) => unknown)(...args);

/** Model of a component on a rectangle or a box. */
function modelOf(component: PDEComponentDescriptor, size: number[], Hmax: number): PDEModel {
  const model = createpde(component.numEquations);
  const [x, y, z] = size.map((s): [number, number] => [0, s]);
  model.setGeometry(z ? { shape: 'cuboid', x, y, z } : { shape: 'rectangle', x, y });
  specifyCoefficients(model, component.toCoefficients());
  generateMesh(model, { Hmax, GeometricOrder: 'quadratic' });
  return model;
}

/** Apply a Neumann descriptor to edges or faces. */
const applyFlux = (model: PDEModel, value: PDENeumannDescriptor, regions: number[]): void => {
  const type = model.PDESystemSize === 3 ? 'Face' : 'Edge';
  applyBoundaryCondition(model, 'neumann', type, regions, { g: value.value, q: value.robinCoeff });
};

const stationary = (model: PDEModel): StationaryResults => solvepde(model) as StationaryResults;

describe('terms and the boundary normal', () => {
  it('describe the operator', () => {
    const vars = { dependent: 'u', independent: XY };
    expect(LaplacianPDETerm(vars)).toMatchObject({
      kind: 'LaplacianPDETerm',
      coefficient: 1,
      symbolicForm: 'Inactive[Div][Inactive[Grad][u, {x, y}], {x, y}]',
    });
    expect(ReactionPDETerm(vars, 3)).toMatchObject({ kind: 'ReactionPDETerm', coefficient: 3 });
    expect(ReactionPDETerm(vars, 3).symbolicForm).toBe('3 * u');
    expect(SourcePDETerm(vars, 5)).toMatchObject({
      kind: 'SourcePDETerm',
      coefficient: 5,
      symbolicForm: '-(5)',
    });
    expect(() => ReactionPDETerm(vars, NaN)).toThrow();
    expect(() => callWith(SourcePDETerm, vars, 'f')).toThrow(TypeError);
    expect(() => SourcePDETerm(vars, [])).toThrow(TypeError);
    expect(() => callWith(LaplacianPDETerm, null)).toThrow(TypeError);
  });

  it('NeumannBoundaryUnitNormal gives the flux of a field on each side', () => {
    const normal = NeumannBoundaryUnitNormal(XY);
    expect(normal.symbolicForm).toBe('NeumannBoundaryUnitNormal[{x, y}]');
    expect(normal.evaluate({ x: 0, y: 0, nx: 0.6, ny: 0.8 })).toEqual([0.6, 0.8]);
    // u = x² - y² has the gradient (2x, -2y): take the flux on three sides
    const model = modelOf(PoissonPDEComponent(['u', XY], { PoissonSourceTerm: 0 }), [1, 1], 0.4);
    const g = normal.dot(({ x, y }) => [2 * x, -2 * y]);
    applyBoundaryCondition(model, 'neumann', 'Edge', [RIGHT, TOP, LEFT], { g });
    applyBoundaryCondition(model, 'dirichlet', 'Edge', BOTTOM, { u: ({ x }) => x * x });
    const result = stationary(model);
    for (const [x, y] of [
      [0.3, 0.9],
      [1, 1],
      [0, 0.5],
    ]) {
      expect(result.interpolateSolution(x, y)).toBeCloseTo(x * x - y * y, 11);
    }
    expect(() => normal.evaluate({ x: 0, y: 0 })).toThrow(TypeError);
    expect(() => normal.dot([1, 2, 3])).toThrow(RangeError);
    expect(() => NeumannBoundaryUnitNormal(['x'])).toThrow(RangeError);
    expect(() => callWith(NeumannBoundaryUnitNormal, 'xy')).toThrow(TypeError);
  });
});

describe('scalar components', () => {
  it('PoissonPDEComponent has the source 1 by default', () => {
    const model = modelOf(PoissonPDEComponent(['u', XY]), [1, 1], 0.12);
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    // Error of quadratic elements at this size: 4e-6
    expect(
      Math.abs((stationary(model).interpolateSolution(0.5, 0.5) as number) - ref.poissonCenter)
    ).toBeLessThan(1e-5);
    expect(() => callWith(PoissonPDEComponent, ['u', XY], { Source: 1 })).toThrow(TypeError);
  });

  it('MassTransportPDEComponent solves convection, diffusion and reaction', () => {
    // -D c'' + v c' + R c = S with c = 1 + x + x², D = 2, v = 3, R = 0.5
    const [D, v, R] = [2, 3, 0.5];
    const c = (x: number): number => 1 + x + x * x;
    const pars = {
      DiffusionCoefficient: D,
      MassConvectionVelocity: [v, 0],
      MassReactionRate: R,
      MassSource: ({ x }: { x: number }): number => -2 * D + v * (1 + 2 * x) + R * c(x),
    };
    for (const ModelForm of ['NonConservative', 'Conservative'] as const) {
      const component = MassTransportPDEComponent(['c', XY], { ...pars, ModelForm });
      expect(component.terms.map((t) => t.kind)).toEqual([
        'DiffusionPDETerm',
        ModelForm === 'Conservative' ? 'ConservativeConvectionPDETerm' : 'ConvectionPDETerm',
        'ReactionPDETerm',
        'SourcePDETerm',
      ]);
      const model = modelOf(component, [1, 0.5], 0.3);
      applyBoundaryCondition(model, 'dirichlet', 'Edge', LEFT, { u: c(0) });
      applyBoundaryCondition(model, 'dirichlet', 'Edge', RIGHT, { u: c(1) });
      expect(stationary(model).interpolateSolution(0.4, 0.2)).toBeCloseTo(c(0.4), 11);
    }
    const transient = MassTransportPDEComponent(['c', XY, 't']);
    expect(transient.coefficients).toMatchObject({ m: 0, d: 1, c: 1, a: 0, f: 0 });
  });

  it('MassImpermeableBoundaryValue stops the species in both model forms', () => {
    // Drift against a wall: -D c' + v c = 0, so c = exp(v (x - 1) / D)
    const [D, v] = [1, 2];
    const vars: [string, string[]] = ['c', XY];
    for (const ModelForm of ['NonConservative', 'Conservative'] as const) {
      const pars = { MassConvectionVelocity: [v, 0], ModelForm };
      const model = modelOf(
        MassTransportPDEComponent(vars, { ...pars, DiffusionCoefficient: D }),
        [1, 0.5],
        0.1
      );
      applyFlux(model, MassImpermeableBoundaryValue('all', vars, pars), [BOTTOM, TOP, LEFT]);
      applyBoundaryCondition(model, 'dirichlet', 'Edge', RIGHT, { u: 1 });
      const result = stationary(model);
      for (const x of [0, 0.5]) {
        const value = result.interpolateSolution(x, 0.25) as number;
        // Measured discretization error 8e-7
        expect(Math.abs(value - exp((v * (x - 1)) / D))).toBeLessThan(5e-6);
      }
    }
    expect(MassImpermeableBoundaryValue('all', vars).value).toBe(0);
    expect(() =>
      callWith(MassImpermeableBoundaryValue, 'all', vars, { ModelForm: 'Weak' })
    ).toThrow(TypeError);
    expect(() =>
      MassImpermeableBoundaryValue('all', vars, { MassConvectionVelocity: [1] })
    ).toThrow(RangeError);
    expect(() => MassTransportPDEComponent(vars, { MassConvectionVelocity: [1] })).toThrow(
      RangeError
    );
  });

  it('WavePDEComponent propagates a damped mode', () => {
    const component = WavePDEComponent(['u', XY, 't'], {
      WavePropagationSpeed: 0.5,
      DampingCoefficient: 1,
    });
    expect(component.coefficients).toMatchObject({ m: 1, d: 1, c: 0.25 });
    const model = modelOf(component, [1, 1], 0.2);
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    setInitialConditions(model, ({ x, y }) => sin(PI * x) * sin(PI * y), 0);
    const times = Array.from({ length: 101 }, (_, i) => i / 100);
    const result = solvepde(model, times) as TimeDependentResults;
    ref.dampedWave.forEach((expected, i) => {
      const value = result.interpolateSolution(0.5, 0.5, 1, 50 * (i + 1) + 1) as number;
      // Measured error of space and time steps 1e-3
      expect(Math.abs(value - expected)).toBeLessThan(3e-3);
    });
    expect(() => WavePDEComponent(['u', XY])).toThrow(TypeError);
    expect(() => WavePDEComponent(['u', XY, 't'], { WavePropagationSpeed: [1, 2] })).toThrow(
      TypeError
    );
  });

  it('SchrodingerPDEComponent gives energies and the phase of a state', () => {
    const box = SchrodingerPDEComponent(['psi', XY], { Mass: [1, 4] });
    const model = modelOf(box, [1, 2], 0.2);
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    const { Eigenvalues } = solvepdeeig(model, [0, 12]) as EigenResults;
    ref.boxEnergies.forEach((energy, i) =>
      // Measured relative errors 4e-4 to 7e-3; they fall by 15 when Hmax is halved
      expect(Math.abs(Eigenvalues[i] / energy - 1)).toBeLessThan(1e-2)
    );

    // i ψ' = H ψ with V = 3: the ground state turns with E = π² + 3
    const energy = PI * PI + 3;
    const moving = SchrodingerPDEComponent(['psi', XY, 't'], { SchrodingerPotential: 3 });
    expect(moving.numEquations).toBe(2);
    const wave = modelOf(moving, [1, 1], 0.25);
    applyBoundaryCondition(wave, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: [0, 0] });
    setInitialConditions(wave, ({ x, y }) => [sin(PI * x) * sin(PI * y), 0]);
    const times = Array.from({ length: 101 }, (_, i) => i / 1000);
    const result = solvepde(wave, times) as TimeDependentResults;
    const at = (eq: number): number => result.interpolateSolution(0.5, 0.5, eq, 101) as number;
    // Measured error 1e-3
    expect(Math.abs(at(1) - cos(energy * 0.1))).toBeLessThan(5e-3);
    expect(Math.abs(at(2) + sin(energy * 0.1))).toBeLessThan(5e-3);

    const h = SchrodingerPDEComponent(['psi', XY], { PlanckConstant: 2 * PI, Mass: 2 });
    expect(h.coefficients.c).toBeCloseTo(0.25, 15);
    expect(() =>
      SchrodingerPDEComponent(['psi', XY], { PlanckConstant: 1, ReducedPlanckConstant: 1 })
    ).toThrow(TypeError);
    expect(() => SchrodingerPDEComponent(['psi', XY], { Mass: [1, 2, 3] })).toThrow(RangeError);
    expect(() => SchrodingerPDEComponent(['psi', XY, 't'], { Mass: [1, 2] })).toThrow(RangeError);
    expect(() => SchrodingerPDEComponent(['psi', XY], { Mass: 0 })).toThrow(RangeError);
  });
});

describe('field components', () => {
  it('MagneticPDEComponent solves the skin effect of a harmonic field', () => {
    // ν = 1 and ωσ = 5 on 0 <= x <= 2 with A = 1 at both ends
    const component = MagneticPDEComponent(['A', XY], {
      VacuumPermeability: 1,
      ElectricalConductivity: 2.5,
      Frequency: 2,
    });
    expect(component.numEquations).toBe(2);
    expect(component.coefficients.a).toEqual([
      [0, -5],
      [5, 0],
    ]);
    const model = modelOf(component, [2, 0.5], 0.15);
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [LEFT, RIGHT], { u: [1, 0] });
    const result = stationary(model);
    ref.skin.forEach(([re, im], i) => {
      const x = 1 + i / 2;
      // Measured error 2e-5
      expect(Math.abs((result.interpolateSolution(x, 0.2, 1) as number) - re)).toBeLessThan(1e-4);
      expect(Math.abs((result.interpolateSolution(x, 0.2, 2) as number) - im)).toBeLessThan(1e-4);
    });
  });

  it('MagneticPDEComponent solves for the potential of a current in 2-D and 3-D', () => {
    // -ν A'' = J between plates with A = 0: A = J x (1 - x) / (2 ν), ν = 1 / (μ0 μr) = 1/6
    const pars = { VacuumPermeability: 2, RelativePermeability: 3 };
    const plane = MagneticPDEComponent(['A', XY], { ...pars, ExternalCurrentSource: 4 });
    const model = modelOf(plane, [1, 0.5], 0.4);
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [LEFT, RIGHT], { u: 0 });
    expect(stationary(model).interpolateSolution(0.3, 0.2)).toBeCloseTo(12 * 0.21, 11);

    const space = MagneticPDEComponent([['Ax', 'Ay', 'Az'], XYZ], {
      ...pars,
      ExternalCurrentSource: [0, 4, -2],
    });
    expect(space.numEquations).toBe(3);
    const solid = modelOf(space, [1, 0.5, 0.5], 0.6);
    applyBoundaryCondition(solid, 'dirichlet', 'Face', [X0, X1], { u: [0, 0, 0] });
    const result = stationary(solid);
    [0, 12, -6].forEach((k, i) =>
      expect(result.interpolateSolution(0.3, 0.2, 0.3, i + 1)).toBeCloseTo(k * 0.21, 10)
    );
    const transient = MagneticPDEComponent(['A', XY, 't'], { ElectricalConductivity: 7 });
    expect(transient.coefficients.d).toBe(7);
    expect((transient.coefficients.c as number) * 4e-7 * PI).toBeCloseTo(1, 8);
    expect(() => MagneticPDEComponent(['A', XYZ], { RelativePermeability: () => 1 })).toThrow(
      RangeError
    );
    expect(() => MagneticPDEComponent(['A', XY], { ElectricalConductivity: 1 })).toThrow(TypeError);
    expect(() => MagneticPDEComponent(['A', XY, 't'], { Frequency: 1 })).toThrow(TypeError);
    expect(() => MagneticPDEComponent(['A', XY], { RelativePermeability: -1 })).toThrow(RangeError);
    expect(() => MagneticPDEComponent(['A', XY], { ExternalCurrentSource: [1, 2] })).toThrow(
      RangeError
    );
  });

  it('MagnetostaticPDEComponent solves for the scalar potential', () => {
    // -(μ V')' = ρ with V = 0 at both ends: V = ρ x (1 - x) / (2 μ), μ = 2 · 3
    const component = MagnetostaticPDEComponent(['V', XY], {
      VacuumPermeability: 2,
      RelativePermeability: [
        [3, 0],
        [0, 1],
      ],
      MagneticChargeDensity: 6,
    });
    const model = modelOf(component, [1, 0.5], 0.4);
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [LEFT, RIGHT], { u: 0 });
    expect(stationary(model).interpolateSolution(0.3, 0.2)).toBeCloseTo(0.105, 12);
    const callback = MagnetostaticPDEComponent(['V', XY], { RelativePermeability: () => 2 });
    const c = callback.coefficients.c as (l: { x: number; y: number }, s: object) => number;
    expect(c({ x: 0, y: 0 }, {}) / (8e-7 * PI)).toBeCloseTo(1, 8);
    expect(() => MagnetostaticPDEComponent(['V', XY], { VacuumPermeability: 0 })).toThrow(
      RangeError
    );
  });
});

describe('SolidMechanicsPDEComponent and SolidBoundaryLoadValue', () => {
  const [E, nu] = [200, 0.3];
  const vars2: [string[], string[]] = [['u', 'v'], XY];
  const vars3: [string[], string[]] = [['u', 'v', 'w'], XYZ];

  it('pull a plate in plane stress and plane strain', () => {
    const load = SolidBoundaryLoadValue('all', vars2, { Traction: [10, 0] });
    for (const [form, ex, ey] of [
      ['PlaneStress', 1 / E, -nu / E],
      ['PlaneStrain', (1 - nu * nu) / E, (-nu * (1 + nu)) / E],
    ] as const) {
      const component = SolidMechanicsPDEComponent(vars2, {
        YoungModulus: E,
        PoissonRatio: nu,
        SolidMechanicsModelForm: form,
      });
      const model = modelOf(component, [2, 1], 0.6);
      applyBoundaryCondition(model, 'dirichlet', 'Edge', LEFT, { u: 0, EquationIndex: 1 });
      applyBoundaryCondition(model, 'dirichlet', 'Edge', BOTTOM, { u: 0, EquationIndex: 2 });
      applyFlux(model, load, [RIGHT]);
      const result = stationary(model);
      expect(result.interpolateSolution(1.5, 0.7, 1)).toBeCloseTo(10 * ex * 1.5, 12);
      expect(result.interpolateSolution(1.5, 0.7, 2)).toBeCloseTo(10 * ey * 0.7, 12);
    }
  });

  it('press and pull a block in 3-D', () => {
    // Pressure on all free faces: u = -p (1 - 2ν) x / E. The pairs of constants agree.
    const [lambda, G] = [(E * nu) / ((1 + nu) * (1 - 2 * nu)), E / (2 * (1 + nu))];
    for (const pars of [
      { LameParameter: lambda, ShearModulus: G },
      { BulkModulus: lambda + (2 / 3) * G, ShearModulus: G },
    ]) {
      const component = SolidMechanicsPDEComponent(vars3, pars);
      expect(component.parameters.YoungModulus).toBeCloseTo(E, 10);
      expect(component.parameters.PoissonRatio).toBeCloseTo(nu, 13);
      const model = modelOf(component, [1, 1, 1], 0.8);
      [X0, Y0, Z0].forEach((face, i) =>
        applyBoundaryCondition(model, 'dirichlet', 'Face', face, { u: 0, EquationIndex: i + 1 })
      );
      applyFlux(model, SolidBoundaryLoadValue('all', vars3, { Pressure: 5 }), [X1, Y1, Z1]);
      const result = stationary(model);
      const strain = (-5 * (1 - 2 * nu)) / E;
      [0.4, 0.7, 0.9].forEach((x, i) =>
        expect(result.interpolateSolution(0.4, 0.7, 0.9, i + 1)).toBeCloseTo(strain * x, 12)
      );
    }
    // A total force over an area is a traction
    const force = SolidBoundaryLoadValue('all', vars3, { Force: [6, 0, 3], BoundaryArea: 3 });
    const value = force.value as (l: object, s: object) => number[];
    expect(value({ x: 0, y: 0, z: 0, nx: 1, ny: 0, nz: 0 }, {})).toEqual([2, 0, 1]);
  });

  it('hang a bar under its weight', () => {
    // ν = 0: E u'' = -ρg, free end at x = 1: u = ρg (x - x²/2) / E
    const component = SolidMechanicsPDEComponent(vars2, {
      YoungModulus: E,
      PoissonRatio: 0,
      BodyForce: [8, 0],
    });
    const model = modelOf(component, [1, 0.3], 0.3);
    applyBoundaryCondition(model, 'dirichlet', 'Edge', LEFT, { u: [0, 0] });
    expect(stationary(model).interpolateSolution(0.6, 0.1, 1)).toBeCloseTo((8 * 0.42) / E, 12);
    const moving = SolidMechanicsPDEComponent([['u', 'v'], XY, 't'], {
      YoungModulus: E,
      PoissonRatio: nu,
      MassDensity: 3,
    });
    expect(moving.coefficients.m).toBe(3);
    expect(moving.terms.map((t) => t.kind)).toEqual(['DerivativePDETerm', 'SourcePDETerm']);
  });

  it('reject wrong input', () => {
    const solid = (pars: object) => () => callWith(SolidMechanicsPDEComponent, vars2, pars);
    expect(solid({ YoungModulus: 1 })).toThrow(TypeError);
    expect(solid({ YoungModulus: 1, ShearModulus: 1 })).toThrow(TypeError);
    expect(solid({ YoungModulus: 1, PoissonRatio: 0.5 })).toThrow(RangeError);
    expect(solid({ YoungModulus: -1, PoissonRatio: 0.3 })).toThrow(RangeError);
    expect(solid({ YoungModulus: 1, PoissonRatio: 0.3, Thickness: 1 })).toThrow(TypeError);
    expect(solid({ YoungModulus: 1, PoissonRatio: 0.3, BodyForce: [1, 2, 3] })).toThrow(RangeError);
    expect(solid({ YoungModulus: 1, PoissonRatio: 0.3, SolidMechanicsModelForm: 'Shell' })).toThrow(
      TypeError
    );
    expect(() => SolidBoundaryLoadValue('all', vars2, {})).toThrow(TypeError);
    expect(() => SolidBoundaryLoadValue('all', vars2, { Force: [1, 2] })).toThrow(TypeError);
    expect(() => SolidBoundaryLoadValue('all', vars2, { Traction: [1] })).toThrow(RangeError);
    expect(() => callWith(SolidBoundaryLoadValue, 'all', vars2, { Load: 1 })).toThrow(TypeError);
  });
});
