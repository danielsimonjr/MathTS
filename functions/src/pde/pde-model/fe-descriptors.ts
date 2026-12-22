/**
 * Physics descriptors for MATLAB R2023b+ {@link FEModel} (`femodel`):
 * `materialProperties`, `edgeBC`, `faceBC`, `vertexBC`, `farFieldBC`,
 * `edgeIC`, `faceIC`, `cellIC`, `vertexIC`,
 * `edgeLoad`, `faceLoad`, `cellLoad`, and `vertexLoad`.
 *
 * @packageDocumentation
 */

import type {
  PDEBCDescriptor,
  PDECoeffValue,
  PDEICDescriptor,
  PDEInitialValue,
  PDELoadDescriptor,
  PDEMaterialProperties,
} from '../pde-core/types.js';
import {
  assertFiniteNumber,
  assertObject,
  assertPositiveNumber,
  normalizeRegionIDs,
} from '../pde-core/validation.js';

/** Options accepted by {@link materialProperties}. */
export interface PDEMaterialPropertiesInput {
  /** Thermal conductivity `k`. */
  ThermalConductivity?: PDECoeffValue;
  /** Mass density `ρ`. */
  MassDensity?: PDECoeffValue;
  /** Specific heat `c_p`. */
  SpecificHeat?: PDECoeffValue;
  /** Young's modulus `E > 0`. */
  YoungsModulus?: number;
  /** Poisson's ratio `ν ∈ (-1, 0.5)`. */
  PoissonsRatio?: number;
  /** 2-D structural formulation (`'planeStress'` or `'planeStrain'`, default `'planeStress'`). */
  PlaneType?: 'planeStress' | 'planeStrain';
  /** Coefficient of thermal expansion. */
  CTE?: number;
  /** Relative electric permittivity `ε_r`. */
  RelativePermittivity?: PDECoeffValue;
  /** Vacuum permittivity `ε_0` (default `8.8541878128e-12`). */
  VacuumPermittivity?: number;
  /** Relative magnetic permeability `μ_r`. */
  RelativePermeability?: PDECoeffValue;
  /** Electrical conductivity `σ`. */
  ElectricConductivity?: PDECoeffValue;
  /** Optional 2-D Face ID(s) for heterogeneous materials. */
  Face?: number | number[];
  /** Optional 3-D Cell ID(s) for heterogeneous materials. */
  Cell?: number | number[];
}

/**
 * Create a validated {@link PDEMaterialProperties} descriptor for thermal,
 * structural, or electromagnetic `FEModel` analyses (MATLAB `materialProperties`).
 */
export function materialProperties(options: PDEMaterialPropertiesInput): PDEMaterialProperties {
  assertObject('materialProperties', 'options', options);
  if (options.YoungsModulus !== undefined) {
    assertPositiveNumber('materialProperties', 'YoungsModulus', options.YoungsModulus);
  }
  if (options.PoissonsRatio !== undefined) {
    const nu = assertFiniteNumber('materialProperties', 'PoissonsRatio', options.PoissonsRatio);
    if (!(nu > -1 && nu < 0.5)) {
      throw new RangeError(`materialProperties: PoissonsRatio must lie in (-1, 0.5) (got ${nu})`);
    }
  }
  if (typeof options.ThermalConductivity === 'number') {
    assertPositiveNumber('materialProperties', 'ThermalConductivity', options.ThermalConductivity);
  }
  if (typeof options.MassDensity === 'number') {
    assertPositiveNumber('materialProperties', 'MassDensity', options.MassDensity);
  }
  if (typeof options.SpecificHeat === 'number') {
    assertPositiveNumber('materialProperties', 'SpecificHeat', options.SpecificHeat);
  }
  if (typeof options.RelativePermittivity === 'number') {
    assertPositiveNumber(
      'materialProperties',
      'RelativePermittivity',
      options.RelativePermittivity
    );
  }
  if (typeof options.ElectricConductivity === 'number') {
    assertPositiveNumber(
      'materialProperties',
      'ElectricConductivity',
      options.ElectricConductivity
    );
  }
  if (options.VacuumPermittivity !== undefined) {
    assertPositiveNumber('materialProperties', 'VacuumPermittivity', options.VacuumPermittivity);
  }

  let regionType: 'Face' | 'Cell' | 'All' = 'All';
  let regionID: number[] = [];
  if (options.Face !== undefined) {
    regionType = 'Face';
    regionID = normalizeRegionIDs('materialProperties', options.Face);
  } else if (options.Cell !== undefined) {
    regionType = 'Cell';
    regionID = normalizeRegionIDs('materialProperties', options.Cell);
  }

  return {
    kind: 'MaterialProperties',
    ThermalConductivity: options.ThermalConductivity,
    MassDensity: options.MassDensity,
    SpecificHeat: options.SpecificHeat,
    YoungsModulus: options.YoungsModulus,
    PoissonsRatio: options.PoissonsRatio,
    PlaneType: options.PlaneType ?? 'planeStress',
    CTE: options.CTE,
    RelativePermittivity: options.RelativePermittivity,
    VacuumPermittivity: options.VacuumPermittivity ?? 8.8541878128e-12,
    RelativePermeability: options.RelativePermeability,
    ElectricConductivity: options.ElectricConductivity,
    RegionType: regionType,
    RegionID: regionID,
  };
}

/** Input options for `edgeBC`, `faceBC`, and `vertexBC`. */
export interface PDEBCInput {
  Temperature?: PDECoeffValue;
  Value?: PDECoeffValue;
  u?: PDECoeffValue;
  HeatFlux?: PDECoeffValue;
  ConvectionCoefficient?: PDECoeffValue;
  AmbientTemperature?: number;
  Emissivity?: number;
  Constraint?: 'fixed' | 'roller' | 'symmetric' | 'free';
  XDisplacement?: PDECoeffValue;
  YDisplacement?: PDECoeffValue;
  ZDisplacement?: PDECoeffValue;
  ElectricPotential?: PDECoeffValue;
  g?: PDECoeffValue;
  q?: PDECoeffValue;
}

function buildBC(kind: 'edgeBC' | 'faceBC' | 'vertexBC', options: PDEBCInput): PDEBCDescriptor {
  assertObject(kind, 'options', options);
  if (options.AmbientTemperature !== undefined) {
    assertFiniteNumber(kind, 'AmbientTemperature', options.AmbientTemperature);
  }
  if (options.Emissivity !== undefined) {
    const eps = assertFiniteNumber(kind, 'Emissivity', options.Emissivity);
    if (eps < 0 || eps > 1) {
      throw new RangeError(`${kind}: Emissivity must be in [0, 1] (got ${eps})`);
    }
  }
  if (
    options.Constraint !== undefined &&
    options.Constraint !== 'fixed' &&
    options.Constraint !== 'roller' &&
    options.Constraint !== 'symmetric' &&
    options.Constraint !== 'free'
  ) {
    throw new TypeError(`${kind}: invalid Constraint '${String(options.Constraint)}'`);
  }
  return {
    kind,
    Temperature: options.Temperature,
    Value: options.Value ?? options.u,
    HeatFlux: options.HeatFlux,
    ConvectionCoefficient: options.ConvectionCoefficient,
    AmbientTemperature: options.AmbientTemperature,
    Emissivity: options.Emissivity,
    Constraint: options.Constraint,
    XDisplacement: options.XDisplacement,
    YDisplacement: options.YDisplacement,
    ZDisplacement: options.ZDisplacement,
    ElectricPotential: options.ElectricPotential,
    g: options.g,
    q: options.q,
  };
}

/** Create an edge boundary condition descriptor for {@link FEModel} (MATLAB `edgeBC`). */
export function edgeBC(options: PDEBCInput): PDEBCDescriptor {
  return buildBC('edgeBC', options);
}

/** Create a face boundary condition descriptor for {@link FEModel} (MATLAB `faceBC`). */
export function faceBC(options: PDEBCInput): PDEBCDescriptor {
  return buildBC('faceBC', options);
}

/** Create a vertex boundary condition descriptor for {@link FEModel} (MATLAB `vertexBC`). */
export function vertexBC(options: PDEBCInput): PDEBCDescriptor {
  return buildBC('vertexBC', options);
}

/** Options accepted by {@link farFieldBC}. */
export interface PDEFarFieldBCInput {
  /** Wave number `k` (or Sommerfeld absorbing parameter, default `0` for electrostatic decay). */
  WaveNumber?: number;
  /** Exterior decay rate `α` in `∂u/∂n + (α / r) u = 0` (default `1` in 3-D, `0.5` in 2-D). */
  DecayRate?: number;
  /** Origin `[x0, y0, z0?]` for radial distance `r` (default `[0, 0, 0]`). */
  Origin?: number[];
}

/**
 * Create an absorbing / Sommerfeld / asymptotic far-field boundary condition
 * descriptor for exterior acoustics, electromagnetics, or electrostatics
 * (MATLAB `farFieldBC`).
 */
export function farFieldBC(options?: PDEFarFieldBCInput): PDEBCDescriptor {
  const opts = options ?? {};
  assertObject('farFieldBC', 'options', opts);
  const waveNumber =
    opts.WaveNumber !== undefined
      ? assertFiniteNumber('farFieldBC', 'WaveNumber', opts.WaveNumber)
      : 0;
  const decayRate =
    opts.DecayRate !== undefined
      ? assertFiniteNumber('farFieldBC', 'DecayRate', opts.DecayRate)
      : 1;
  if (opts.Origin !== undefined) {
    if (!Array.isArray(opts.Origin) || (opts.Origin.length !== 2 && opts.Origin.length !== 3)) {
      throw new TypeError('farFieldBC: Origin must be a 2-D or 3-D coordinate array');
    }
    for (let i = 0; i < opts.Origin.length; i++) {
      assertFiniteNumber('farFieldBC', `Origin[${i}]`, opts.Origin[i]);
    }
  }
  return {
    kind: 'farFieldBC',
    WaveNumber: waveNumber,
    DecayRate: decayRate,
    Origin: opts.Origin ? opts.Origin.slice() : undefined,
  };
}

/** Input options for `edgeIC`, `faceIC`, `cellIC`, and `vertexIC`. */
export interface PDEICInput {
  Temperature?: PDEInitialValue;
  Displacement?: PDEInitialValue;
  Velocity?: PDEInitialValue;
  Value?: PDEInitialValue;
}

function buildIC(
  kind: 'edgeIC' | 'faceIC' | 'cellIC' | 'vertexIC',
  options: PDEICInput | number | number[]
): PDEICDescriptor {
  if (typeof options === 'number') {
    assertFiniteNumber(kind, 'value', options);
    return { kind, Value: options };
  }
  if (Array.isArray(options)) {
    for (let i = 0; i < options.length; i++) assertFiniteNumber(kind, `value[${i}]`, options[i]);
    return { kind, Value: options.slice() };
  }
  assertObject(kind, 'options', options);
  return {
    kind,
    Temperature: options.Temperature,
    Displacement: options.Displacement,
    Velocity: options.Velocity,
    Value: options.Value,
  };
}

/** Create an edge initial condition descriptor for {@link FEModel} (MATLAB `edgeIC`). */
export function edgeIC(options: PDEICInput | number | number[]): PDEICDescriptor {
  return buildIC('edgeIC', options);
}

/** Create a face initial condition descriptor for {@link FEModel} (MATLAB `faceIC`). */
export function faceIC(options: PDEICInput | number | number[]): PDEICDescriptor {
  return buildIC('faceIC', options);
}

/** Create a 3-D cell initial condition descriptor for {@link FEModel} (MATLAB `cellIC`). */
export function cellIC(options: PDEICInput | number | number[]): PDEICDescriptor {
  return buildIC('cellIC', options);
}

/** Create a vertex initial condition descriptor for {@link FEModel} (MATLAB `vertexIC`). */
export function vertexIC(options: PDEICInput | number | number[]): PDEICDescriptor {
  return buildIC('vertexIC', options);
}

/** Input options for `edgeLoad`, `faceLoad`, `cellLoad`, and `vertexLoad`. */
export interface PDELoadInput {
  Heat?: PDECoeffValue;
  Pressure?: PDECoeffValue;
  SurfaceTraction?: PDECoeffValue;
  Force?: PDECoeffValue;
  Gravity?: number[];
  ChargeDensity?: PDECoeffValue;
  CurrentSource?: PDECoeffValue;
  Value?: PDECoeffValue;
}

function buildLoad(
  kind: 'edgeLoad' | 'faceLoad' | 'cellLoad' | 'vertexLoad',
  options: PDELoadInput
): PDELoadDescriptor {
  assertObject(kind, 'options', options);
  if (options.Gravity !== undefined) {
    if (
      !Array.isArray(options.Gravity) ||
      (options.Gravity.length !== 2 && options.Gravity.length !== 3)
    ) {
      throw new TypeError(`${kind}: Gravity must be a 2-D or 3-D acceleration vector`);
    }
    for (let i = 0; i < options.Gravity.length; i++) {
      assertFiniteNumber(kind, `Gravity[${i}]`, options.Gravity[i]);
    }
  }
  return {
    kind,
    Heat: options.Heat,
    Pressure: options.Pressure,
    SurfaceTraction: options.SurfaceTraction,
    Force: options.Force,
    Gravity: options.Gravity ? options.Gravity.slice() : undefined,
    ChargeDensity: options.ChargeDensity,
    CurrentSource: options.CurrentSource,
    Value: options.Value,
  };
}

/** Create an edge load/flux/traction descriptor for {@link FEModel} (MATLAB `edgeLoad`). */
export function edgeLoad(options: PDELoadInput): PDELoadDescriptor {
  return buildLoad('edgeLoad', options);
}

/** Create a face load/flux/traction descriptor for {@link FEModel} (MATLAB `faceLoad`). */
export function faceLoad(options: PDELoadInput): PDELoadDescriptor {
  return buildLoad('faceLoad', options);
}

/** Create a 3-D cell volumetric load descriptor for {@link FEModel} (MATLAB `cellLoad`). */
export function cellLoad(options: PDELoadInput): PDELoadDescriptor {
  return buildLoad('cellLoad', options);
}

/** Create a vertex point load descriptor for {@link FEModel} (MATLAB `vertexLoad`). */
export function vertexLoad(options: PDELoadInput): PDELoadDescriptor {
  return buildLoad('vertexLoad', options);
}
