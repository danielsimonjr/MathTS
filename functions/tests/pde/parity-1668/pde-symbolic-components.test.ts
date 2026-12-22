/**
 * Parity tests for issue #1668 (part 1/2): Wolfram PDE operator descriptors,
 * terms, boundary conditions, and end-to-end numerical compilation into `solvepde`.
 */

import { describe, it, expect } from 'vitest';
import {
  AcousticPDEComponent,
  ConservativeConvectionPDETerm,
  ConvectionPDETerm,
  DerivativePDETerm,
  DiffusionPDETerm,
  DirichletCondition,
  ElectricCurrentPDEComponent,
  ElectrostaticPDEComponent,
  FluidFlowPDEComponent,
  HeatTransferPDEComponent,
  HelmholtzPDEComponent,
  Inactive,
  NeumannValue,
  PeriodicBoundaryCondition,
  StationaryResults,
  applyBoundaryCondition,
  createpde,
  generateMesh,
  solvepde,
  specifyCoefficients,
} from '../../../src/index.js';

describe('Wolfram PDE terms, boundary descriptors, and Inactive wrapper', () => {
  it('constructs Inactive, DirichletCondition, NeumannValue, and PeriodicBoundaryCondition descriptors', () => {
    const inact = Inactive('Div', Inactive('Grad', 'u', ['x', 'y']), ['x', 'y']);
    expect(inact.kind).toBe('Inactive');
    expect(inact.head).toBe('Div');
    expect(inact.toString()).toContain('Inactive[Div]');
    expect(inact.toString()).toContain('Inactive[Grad]');
    expect(inact.activate()).toEqual({ activated: 'Div', args: inact.args });

    const fnInactive = Inactive((a: unknown, b: unknown) => Number(a) + Number(b), 3, 4);
    expect(fnInactive.activate()).toBe(7);

    const dc = DirichletCondition(100, (x) => Math.abs(x) < 1e-9, 1);
    expect(dc.kind).toBe('DirichletCondition');
    expect(dc.value).toBe(100);
    expect(typeof dc.predicate === 'function' && dc.predicate(0, 0.5)).toBe(true);

    const dcAll = DirichletCondition(0);
    expect(dcAll.predicate).toBe('all');

    const nv = NeumannValue(5, (x) => Math.abs(x - 1) < 1e-9, 2);
    expect(nv.kind).toBe('NeumannValue');
    expect(nv.value).toBe(5);
    expect(nv.robinCoeff).toBe(2);

    const pbc = PeriodicBoundaryCondition(
      1,
      (x) => Math.abs(x - 1) < 1e-9,
      (pt) => [pt[0] - 1, pt[1]],
      0
    );
    expect(pbc.kind).toBe('PeriodicBoundaryCondition');
    expect(pbc.mapping([1, 0.5])).toEqual([0, 0.5]);
  });

  it('constructs DiffusionPDETerm, ConvectionPDETerm, ConservativeConvectionPDETerm, and DerivativePDETerm', () => {
    const vars = { dependent: 'u', independent: ['x', 'y'] };
    const diff = DiffusionPDETerm(vars, 2.5);
    expect(diff.kind).toBe('DiffusionPDETerm');
    expect(diff.symbolicForm).toContain('Inactive[Div]');

    const conv = ConvectionPDETerm(vars, [1, -2]);
    expect(conv.kind).toBe('ConvectionPDETerm');
    expect(conv.symbolicForm).toContain('Inactive[Grad]');

    const consConv = ConservativeConvectionPDETerm(vars, [1, 0]);
    expect(consConv.kind).toBe('ConservativeConvectionPDETerm');
    expect(consConv.symbolicForm).toContain('Inactive[Div]');

    const deriv = DerivativePDETerm(['u', ['x', 'y'], 't'], [2, 0, 0], 1);
    expect(deriv.kind).toBe('DerivativePDETerm');
    expect(deriv.orders).toEqual([2, 0, 0]);
    expect(deriv.symbolicForm).toContain('t^2');
  });
});

describe('Wolfram physics PDE components and end-to-end FEM solve', () => {
  it('builds HeatTransferPDEComponent and solves steady heat conduction end-to-end', () => {
    const comp = HeatTransferPDEComponent(['T', ['x', 'y']], {
      ThermalConductivity: 2,
      HeatSource: 4,
    });
    expect(comp.kind).toBe('HeatTransferPDEComponent');
    expect(comp.numEquations).toBe(1);
    expect(comp.coefficients.c).toBe(2);
    expect(comp.coefficients.f).toBe(4);

    // Solve -2*(T_xx + T_yy) = 4 on [0,1]^2 with T(x=0)=0, T(x=1)=0, insulated top/bottom
    // Exact 1-D parabola: T(x) = x * (1 - x) => T(0.5, 0.5) = 0.25!
    const model = createpde(1);
    model.setGeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    specifyCoefficients(model, comp.toCoefficients());
    applyBoundaryCondition(model, 'dirichlet', 'Edge', [2, 4], { u: 0 });
    generateMesh(model, { Hmax: 0.2, GeometricOrder: 'quadratic' });

    const res = solvepde(model) as StationaryResults;
    expect(res.interpolateSolution(0.5, 0.5) as number).toBeCloseTo(0.25, 10);
    expect(res.interpolateSolution(0.25, 0.5) as number).toBeCloseTo(0.1875, 10);

    // Transient heat transfer with advection
    const trComp = HeatTransferPDEComponent(['T', ['x', 'y'], 't'], {
      ThermalConductivity: 1,
      MassDensity: 2,
      SpecificHeatCapacity: 3,
      HeatTransferVelocity: [0.5, 0],
      Conservative: true,
    });
    expect(trComp.coefficients.d).toBe(6);
    expect(trComp.coefficients.conservativeConvection).toBe(true);
  });

  it('builds Helmholtz, Acoustic, Electrostatic, ElectricCurrent, and FluidFlow PDE components', () => {
    // Helmholtz: -Lap(u) - k^2 u = f, u = sin(pi x) sin(pi y), k = 1 => f = (2 pi^2 - 1) u
    const helm = HelmholtzPDEComponent(['u', ['x', 'y']], {
      WaveNumber: 1,
      Source: (loc) =>
        (2 * Math.PI * Math.PI - 1) * Math.sin(Math.PI * loc.x) * Math.sin(Math.PI * loc.y),
    });
    expect(helm.coefficients.a).toBe(-1);
    const mHelm = createpde(1);
    mHelm.setGeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    specifyCoefficients(mHelm, helm.toCoefficients());
    applyBoundaryCondition(mHelm, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
    generateMesh(mHelm, { Hmax: 0.125, GeometricOrder: 'quadratic' });
    const rHelm = solvepde(mHelm) as StationaryResults;
    expect(Math.abs((rHelm.interpolateSolution(0.5, 0.5) as number) - 1.0)).toBeLessThan(1e-3);

    // Acoustic (time domain & frequency domain)
    const acTime = AcousticPDEComponent(['p', ['x', 'y'], 't'], {
      SoundSpeed: 340,
      MassDensity: 1.2,
    });
    expect(acTime.coefficients.c).toBeCloseTo(1 / 1.2, 12);
    expect(acTime.coefficients.m).toBeCloseTo(1 / (1.2 * 340 * 340), 14);

    const acFreq = AcousticPDEComponent(['p', ['x', 'y']], {
      SoundSpeed: 340,
      MassDensity: 1.2,
      Frequency: 100,
    });
    expect(acFreq.coefficients.a).toBeCloseTo(-10000 / (1.2 * 340 * 340), 14);

    // Electrostatic
    const elec = ElectrostaticPDEComponent(['V', ['x', 'y']], {
      RelativePermittivity: 4,
      ElectricConstant: 1,
      ChargeDensity: 0,
    });
    expect(elec.coefficients.c).toBe(4);

    // Electric current
    const curr = ElectricCurrentPDEComponent(['V', ['x', 'y']], {
      ElectricConductivity: 5.96e7,
      CurrentSource: 10,
    });
    expect(curr.coefficients.c).toBe(5.96e7);
    expect(curr.coefficients.f).toBe(10);

    // Fluid flow (Stokes & transient Navier-Stokes)
    const stokes = FluidFlowPDEComponent(
      [
        ['u', 'v'],
        ['x', 'y'],
      ],
      {
        DynamicViscosity: 0.01,
        MassDensity: 1000,
        FlowModel: 'Stokes',
        BodyForce: [1, 0],
      }
    );
    expect(stokes.numEquations).toBe(2);
    expect(stokes.coefficients.c).toBe(0.01);

    const ns = FluidFlowPDEComponent([['u', 'v'], ['x', 'y'], 't'], {
      DynamicViscosity: 0.01,
      MassDensity: 1000,
      FlowModel: 'NavierStokes',
    });
    expect(ns.coefficients.d).toBe(1000);
    expect(ns.terms.some((t) => t.kind === 'ConvectionPDETerm')).toBe(true);
  });
});
