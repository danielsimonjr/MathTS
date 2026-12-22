/**
 * Unified physics finite-element model {@link FEModel} and {@link femodel}
 * factory (mirrors MATLAB R2023b+ `femodel`).
 *
 * Supports thermal (`thermalSteady`, `thermalTransient`), structural
 * (`structuralStatic`, `structuralModal`, `structuralTransient`), electrostatic,
 * DC conduction, and general PDE analyses in 2-D and 3-D.
 *
 * @packageDocumentation
 */

import type {
  PDEAnalysisType,
  PDEBCDescriptor,
  PDECoefficientsOptions,
  PDEFEMatrices,
  PDEICDescriptor,
  PDELoadDescriptor,
  PDEMaterialProperties,
  PDEMeshOptions,
  PDERadiationSettings,
  PDEReduceOptions,
} from '../pde-core/types.js';
import { assertObject } from '../pde-core/validation.js';
import { PDEGeometry } from '../pde-geometry/geometry-base.js';
import { fegeometry, type PDEGeometryInput } from '../pde-geometry/geometry-constructors.js';
import { FEMesh } from '../pde-mesh/fe-mesh.js';
import { generateMesh } from '../pde-mesh/mesh-queries.js';
import type {
  EigenResults,
  StationaryResults,
  TimeDependentResults,
} from '../pde-results/results-classes.js';
import {
  ReducedStructuralModel,
  ReducedThermalModel,
  reducePDEModel,
} from '../pde-solvers/reduce-model.js';
import { solveFEModel } from '../pde-solvers/solve-pde.js';
import {
  PDEModel,
  applyBoundaryCondition,
  setInitialConditions,
  specifyCoefficients,
} from './pde-model.js';
import { STEFAN_BOLTZMANN_SI } from './radiation.js';

/** Options accepted by {@link femodel}. */
export interface FEModelOptions {
  /** Physics analysis type (default `'thermalSteady'`). */
  AnalysisType?: PDEAnalysisType;
  /** Optional geometry (`PDEGeometry`, shape descriptor, `dl`, STL/OBJ, etc.). */
  Geometry?: PDEGeometryInput;
  /** Optional material properties (single or per-region array). */
  MaterialProperties?: PDEMaterialProperties | PDEMaterialProperties[];
  /** Optional number of equations for `'general'` analysis (default `1`). */
  NumEquations?: number;
  /** Optional Stefan-Boltzmann constant for thermal radiation (default SI value). */
  StefanBoltzmannConstant?: number;
}

const VALID_ANALYSES = new Set<PDEAnalysisType>([
  'general',
  'thermalSteady',
  'thermalTransient',
  'structuralStatic',
  'structuralModal',
  'structuralTransient',
  'electrostatic',
  'dcConduction',
]);

/**
 * Unified physics finite-element model (mirrors MATLAB `femodel`).
 *
 * Holds geometry, mesh, material properties, boundary conditions (`EdgeBC`,
 * `FaceBC`, `VertexBC`), initial conditions (`EdgeIC`, `FaceIC`, `CellIC`,
 * `VertexIC`), loads (`EdgeLoad`, `FaceLoad`, `CellLoad`, `VertexLoad`), and
 * radiation settings, translating them into a standard FEM formulation on `.solve()`.
 */
export class FEModel {
  /** Runtime kind tag. */
  readonly kind = 'FEModel' as const;
  /** Physics analysis mode. */
  readonly AnalysisType: PDEAnalysisType;
  /** Number of PDE unknowns per mesh node. */
  readonly NumEquations: number;
  /** Attached 2-D or 3-D geometry. */
  Geometry?: PDEGeometry;
  /** Generated or attached finite-element mesh. */
  Mesh?: FEMesh;
  /** Material properties (global or per-subdomain). */
  MaterialProperties?: PDEMaterialProperties | PDEMaterialProperties[];
  /** Edge boundary conditions keyed by 1-based edge ID. */
  EdgeBC: Record<number, PDEBCDescriptor> = {};
  /** Face boundary conditions keyed by 1-based face ID. */
  FaceBC: Record<number, PDEBCDescriptor> = {};
  /** Vertex boundary conditions keyed by 1-based vertex ID. */
  VertexBC: Record<number, PDEBCDescriptor> = {};
  /** Edge initial conditions keyed by 1-based edge ID (or `0` for global). */
  EdgeIC: Record<number, PDEICDescriptor> = {};
  /** Face initial conditions keyed by 1-based face ID (or `0` for global). */
  FaceIC: Record<number, PDEICDescriptor> = {};
  /** Cell initial conditions keyed by 1-based cell ID (or `0` for global). */
  CellIC: Record<number, PDEICDescriptor> = {};
  /** Vertex initial conditions keyed by 1-based vertex ID. */
  VertexIC: Record<number, PDEICDescriptor> = {};
  /** Edge loads keyed by 1-based edge ID. */
  EdgeLoad: Record<number, PDELoadDescriptor> = {};
  /** Face loads keyed by 1-based face ID. */
  FaceLoad: Record<number, PDELoadDescriptor> = {};
  /** Cell volumetric loads keyed by 1-based cell ID. */
  CellLoad: Record<number, PDELoadDescriptor> = {};
  /** Vertex concentrated loads keyed by 1-based vertex ID. */
  VertexLoad: Record<number, PDELoadDescriptor> = {};
  /** Optional general PDE coefficients (for `'general'` analysis). */
  GeneralCoefficients?: PDECoefficientsOptions;
  /** Stefan-Boltzmann constant for thermal radiation. */
  StefanBoltzmannConstant: number;
  /** Optional enclosure radiation configuration (from `setupRadiation`). */
  RadiationSettings?: PDERadiationSettings;

  /** Construct an {@link FEModel}. */
  constructor(options?: FEModelOptions) {
    const opts = options ?? {};
    assertObject('FEModel', 'options', opts);
    const analysis = opts.AnalysisType ?? 'thermalSteady';
    if (!VALID_ANALYSES.has(analysis)) {
      throw new TypeError(`FEModel: unsupported AnalysisType '${String(analysis)}'`);
    }
    this.AnalysisType = analysis;
    this.StefanBoltzmannConstant = opts.StefanBoltzmannConstant ?? STEFAN_BOLTZMANN_SI;
    if (opts.Geometry !== undefined) {
      this.Geometry = fegeometry(opts.Geometry);
    }
    this.MaterialProperties = opts.MaterialProperties;

    if (
      analysis === 'structuralStatic' ||
      analysis === 'structuralModal' ||
      analysis === 'structuralTransient'
    ) {
      this.NumEquations = this.Geometry?.Dimension === 3 ? 3 : 2;
    } else if (analysis === 'general') {
      this.NumEquations = opts.NumEquations ?? 1;
    } else {
      this.NumEquations = 1;
    }
  }

  /** Attach geometry to this model. */
  _attachGeometry(geom: PDEGeometry): void {
    this.Geometry = geom;
    this.Mesh = undefined;
  }

  /** Attach mesh to this model. */
  _attachMesh(mesh: FEMesh): void {
    this.Mesh = mesh;
  }

  /** Generate and attach a finite-element mesh via {@link generateMesh}. */
  generateMesh(options?: PDEMeshOptions): FEMesh {
    return generateMesh(this, options);
  }

  /**
   * Translate this physics {@link FEModel} into an equivalent low-level
   * {@link PDEModel} with exact material tensors, BCs, ICs, and loads.
   */
  toPDEModel(): PDEModel {
    if (!this.Geometry && !this.Mesh) {
      throw new Error('FEModel.toPDEModel: attach Geometry or Mesh before solving');
    }
    const dim = this.Mesh?.Dimension ?? this.Geometry?.Dimension ?? 2;
    const isStructural =
      this.AnalysisType === 'structuralStatic' ||
      this.AnalysisType === 'structuralModal' ||
      this.AnalysisType === 'structuralTransient';
    const nEq = isStructural ? dim : this.NumEquations;

    const pde = new PDEModel(nEq);
    pde.Geometry = this.Geometry;
    pde.Mesh = this.Mesh;

    const mats: PDEMaterialProperties[] = this.MaterialProperties
      ? Array.isArray(this.MaterialProperties)
        ? this.MaterialProperties
        : [this.MaterialProperties]
      : [];

    const primaryMat = mats[0];

    // 1. Translate material properties + volumetric loads into PDE coefficients
    if (this.AnalysisType === 'thermalSteady' || this.AnalysisType === 'thermalTransient') {
      const kDefault = primaryMat?.ThermalConductivity ?? 1;
      const rho = typeof primaryMat?.MassDensity === 'number' ? primaryMat.MassDensity : 1;
      const cp = typeof primaryMat?.SpecificHeat === 'number' ? primaryMat.SpecificHeat : 1;
      const dVal = this.AnalysisType === 'thermalTransient' ? rho * cp : 0;

      // Global default coefficient
      let globalHeat = 0;
      const volLoads = dim === 2 ? this.FaceLoad : this.CellLoad;
      if (volLoads[0]?.Heat !== undefined && typeof volLoads[0].Heat === 'number') {
        globalHeat = volLoads[0].Heat;
      }
      specifyCoefficients(pde, { m: 0, d: dVal, c: kDefault, a: 0, f: globalHeat });

      // Per-subdomain material overrides
      for (const mat of mats) {
        if (mat.RegionType && mat.RegionType !== 'All' && mat.RegionID && mat.RegionID.length > 0) {
          const r = typeof mat.MassDensity === 'number' ? mat.MassDensity : rho;
          const c = typeof mat.SpecificHeat === 'number' ? mat.SpecificHeat : cp;
          specifyCoefficients(pde, {
            m: 0,
            d: this.AnalysisType === 'thermalTransient' ? r * c : 0,
            c: mat.ThermalConductivity ?? kDefault,
            a: 0,
            f: globalHeat,
            ...(mat.RegionType === 'Face' ? { Face: mat.RegionID } : { Cell: mat.RegionID }),
          });
        }
      }

      // Per-subdomain volumetric heat sources
      for (const [idStr, load] of Object.entries(volLoads)) {
        const id = Number(idStr);
        if (id <= 0) continue;
        const heat = load.Heat ?? load.Value;
        if (heat !== undefined) {
          specifyCoefficients(pde, {
            m: 0,
            d: dVal,
            c: kDefault,
            a: 0,
            f: heat,
            ...(dim === 2 ? { Face: id } : { Cell: id }),
          });
        }
      }
    } else if (isStructural) {
      const E = primaryMat?.YoungsModulus ?? 200e9;
      const nu = primaryMat?.PoissonsRatio ?? 0.3;
      const rho = typeof primaryMat?.MassDensity === 'number' ? primaryMat.MassDensity : 7850;
      const planeType = primaryMat?.PlaneType ?? 'planeStress';
      pde.Elasticity = {
        YoungsModulus: E,
        PoissonsRatio: nu,
        PlaneType: planeType,
        MassDensity: rho,
      };
      const mCoeff =
        this.AnalysisType === 'structuralModal' || this.AnalysisType === 'structuralTransient'
          ? rho
          : 0;
      let bodyForce: number[] = new Array<number>(dim).fill(0);
      const volLoads = dim === 2 ? this.FaceLoad : this.CellLoad;
      for (const load of Object.values(volLoads)) {
        if (load.Gravity) {
          bodyForce = load.Gravity.slice(0, dim).map((g) => rho * g);
        } else if (Array.isArray(load.Force)) {
          bodyForce = (load.Force as number[]).slice(0, dim);
        }
      }
      specifyCoefficients(pde, { m: mCoeff, d: 0, c: 1, a: 0, f: bodyForce });
    } else if (this.AnalysisType === 'electrostatic') {
      const epsR =
        typeof primaryMat?.RelativePermittivity === 'number' ? primaryMat.RelativePermittivity : 1;
      const eps0 = primaryMat?.VacuumPermittivity ?? 1;
      const cVal = epsR * eps0;
      const volLoads = dim === 2 ? this.FaceLoad : this.CellLoad;
      specifyCoefficients(pde, { m: 0, d: 0, c: cVal, a: 0, f: 0 });
      for (const [idStr, load] of Object.entries(volLoads)) {
        const id = Number(idStr);
        const q = load.ChargeDensity ?? load.Value;
        if (q !== undefined) {
          specifyCoefficients(pde, {
            m: 0,
            d: 0,
            c: cVal,
            a: 0,
            f: q,
            ...(id > 0 ? (dim === 2 ? { Face: id } : { Cell: id }) : {}),
          });
        }
      }
    } else if (this.AnalysisType === 'dcConduction') {
      const sigma = primaryMat?.ElectricConductivity ?? 1;
      specifyCoefficients(pde, { m: 0, d: 0, c: sigma, a: 0, f: 0 });
      const volLoads = dim === 2 ? this.FaceLoad : this.CellLoad;
      for (const [idStr, load] of Object.entries(volLoads)) {
        const id = Number(idStr);
        const src = load.CurrentSource ?? load.Value;
        if (src !== undefined) {
          specifyCoefficients(pde, {
            m: 0,
            d: 0,
            c: sigma,
            a: 0,
            f: src,
            ...(id > 0 ? (dim === 2 ? { Face: id } : { Cell: id }) : {}),
          });
        }
      }
    } else {
      specifyCoefficients(pde, this.GeneralCoefficients ?? { m: 0, d: 0, c: 1, a: 0, f: 0 });
    }

    // 2. Translate boundary conditions (EdgeBC, FaceBC, VertexBC)
    const translateBCMap = (
      regionType: 'Edge' | 'Face' | 'Vertex',
      map: Record<number, PDEBCDescriptor>
    ) => {
      for (const [idStr, bc] of Object.entries(map)) {
        const id = Number(idStr);
        if (!Number.isInteger(id) || id < 1) continue;

        if (bc.kind === 'farFieldBC') {
          const origin = bc.Origin ?? (dim === 3 ? [0, 0, 0] : [0, 0]);
          const alpha = bc.DecayRate ?? (dim === 3 ? 1 : 0.5);
          const kWave = bc.WaveNumber ?? 0;
          applyBoundaryCondition(pde, 'neumann', regionType, id, {
            g: 0,
            q: (loc) => {
              const r = Math.max(
                1e-6,
                Math.hypot(
                  loc.x - origin[0],
                  loc.y - origin[1],
                  dim === 3 ? (loc.z ?? 0) - (origin[2] ?? 0) : 0
                )
              );
              return alpha / r + Math.abs(kWave);
            },
          });
          continue;
        }

        if (isStructural) {
          if (bc.Constraint === 'fixed') {
            applyBoundaryCondition(pde, 'dirichlet', regionType, id, {
              u: new Array<number>(dim).fill(0),
            });
          } else if (bc.Constraint === 'roller') {
            // Roller: zero normal displacement on axis-aligned boundary (defaults to eq 2/y)
            applyBoundaryCondition(pde, 'dirichlet', regionType, id, {
              u: 0,
              EquationIndex: dim === 2 ? [2] : [3],
            });
          } else {
            if (bc.XDisplacement !== undefined) {
              applyBoundaryCondition(pde, 'dirichlet', regionType, id, {
                u: bc.XDisplacement,
                EquationIndex: [1],
              });
            }
            if (bc.YDisplacement !== undefined) {
              applyBoundaryCondition(pde, 'dirichlet', regionType, id, {
                u: bc.YDisplacement,
                EquationIndex: [2],
              });
            }
            if (dim === 3 && bc.ZDisplacement !== undefined) {
              applyBoundaryCondition(pde, 'dirichlet', regionType, id, {
                u: bc.ZDisplacement,
                EquationIndex: [3],
              });
            }
          }
          continue;
        }

        // Scalar physics: Dirichlet value
        const dirVal = bc.Temperature ?? bc.ElectricPotential ?? bc.Value;
        if (dirVal !== undefined) {
          applyBoundaryCondition(pde, 'dirichlet', regionType, id, { u: dirVal });
        } else if (
          bc.HeatFlux !== undefined ||
          bc.ConvectionCoefficient !== undefined ||
          bc.Emissivity !== undefined ||
          bc.g !== undefined ||
          bc.q !== undefined
        ) {
          const hConv = bc.ConvectionCoefficient;
          const tAmb = bc.AmbientTemperature ?? 0;
          const qFlux = bc.HeatFlux ?? bc.g ?? 0;
          if (hConv !== undefined && typeof hConv === 'number') {
            const gTotal = typeof qFlux === 'number' ? qFlux + hConv * tAmb : qFlux;
            applyBoundaryCondition(pde, 'neumann', regionType, id, {
              g: gTotal,
              q: hConv,
              AmbientTemperature: bc.Emissivity !== undefined ? tAmb : undefined,
              Emissivity: bc.Emissivity,
              StefanBoltzmannConstant: this.StefanBoltzmannConstant,
            });
          } else {
            applyBoundaryCondition(pde, 'neumann', regionType, id, {
              g: qFlux,
              q: bc.q ?? 0,
              AmbientTemperature: bc.Emissivity !== undefined ? tAmb : undefined,
              Emissivity: bc.Emissivity,
              StefanBoltzmannConstant: this.StefanBoltzmannConstant,
            });
          }
        }
      }
    };

    translateBCMap('Edge', this.EdgeBC);
    translateBCMap('Face', this.FaceBC);
    translateBCMap('Vertex', this.VertexBC);

    // 3. Translate boundary loads (EdgeLoad in 2-D, FaceLoad in 3-D, VertexLoad)
    const boundaryLoads = dim === 2 ? this.EdgeLoad : this.FaceLoad;
    const bRegionType: 'Edge' | 'Face' = dim === 2 ? 'Edge' : 'Face';
    for (const [idStr, load] of Object.entries(boundaryLoads)) {
      const id = Number(idStr);
      if (!Number.isInteger(id) || id < 1) continue;
      if (isStructural) {
        if (load.SurfaceTraction !== undefined) {
          applyBoundaryCondition(pde, 'neumann', bRegionType, id, { g: load.SurfaceTraction });
        } else if (load.Force !== undefined) {
          applyBoundaryCondition(pde, 'neumann', bRegionType, id, { g: load.Force });
        } else if (load.Pressure !== undefined) {
          const pVal = load.Pressure;
          applyBoundaryCondition(pde, 'neumann', bRegionType, id, {
            g: (loc, state) => {
              const p = typeof pVal === 'function' ? Number(pVal(loc, state)) : Number(pVal);
              const nx = loc.nx ?? 0;
              const ny = loc.ny ?? 0;
              const nz = loc.nz ?? 0;
              return dim === 3 ? [-p * nx, -p * ny, -p * nz] : [-p * nx, -p * ny];
            },
          });
        }
      } else {
        const flux = load.Heat ?? load.Value;
        if (flux !== undefined) {
          applyBoundaryCondition(pde, 'neumann', bRegionType, id, { g: flux });
        }
      }
    }

    // Vertex point loads
    for (const [idStr, load] of Object.entries(this.VertexLoad)) {
      const vid = Number(idStr);
      if (!Number.isInteger(vid) || vid < 1) continue;
      const raw = load.Force ?? load.Heat ?? load.Value;
      if (typeof raw === 'number') {
        const vec = new Array<number>(nEq).fill(0);
        vec[0] = raw;
        pde.PointLoads.push({ vertexID: vid, value: vec });
      } else if (Array.isArray(raw)) {
        pde.PointLoads.push({
          vertexID: vid,
          value: Array.from({ length: nEq }, (_, i) => Number((raw as number[])[i] ?? 0)),
        });
      }
    }

    // 4. Translate initial conditions
    const applyICMap = (
      rt: 'Face' | 'Cell' | 'Edge' | 'Vertex',
      map: Record<number, PDEICDescriptor>
    ) => {
      for (const [idStr, ic] of Object.entries(map)) {
        const id = Number(idStr);
        const u0 = ic.Temperature ?? ic.Displacement ?? ic.Value;
        if (u0 === undefined) continue;
        if (id === 0) {
          setInitialConditions(pde, u0, ic.Velocity);
        } else {
          setInitialConditions(pde, u0, { ut0: ic.Velocity, RegionType: rt, RegionID: id });
        }
      }
    };
    applyICMap('Face', this.FaceIC);
    applyICMap('Cell', this.CellIC);
    applyICMap('Edge', this.EdgeIC);
    applyICMap('Vertex', this.VertexIC);

    // 5. Translate enclosure RadiationSettings (if set)
    if (this.RadiationSettings) {
      const rad = this.RadiationSettings;
      for (let i = 0; i < rad.RegionID.length; i++) {
        applyBoundaryCondition(pde, 'neumann', rad.RegionType, rad.RegionID[i], {
          g: 0,
          q: 0,
          Emissivity: rad.Emissivity[i],
          AmbientTemperature: rad.Settings.AmbientTemperature,
          StefanBoltzmannConstant: rad.Settings.StefanBoltzmannConstant,
        });
      }
    }

    return pde;
  }

  /** Assemble FEM matrices `(K, A, M, D, F, Q, G, H, R)` for this model. */
  assembleMatrices(nullspace: 'none' | 'nullspace' | 'stiff-spring' = 'nullspace'): PDEFEMatrices {
    if (!this.Mesh) this.generateMesh();
    const pde = this.toPDEModel();
    return pde.assembleMatrices(nullspace);
  }

  /**
   * Solve this physics {@link FEModel} (mirrors MATLAB `solve(model, ...)`).
   *
   * - Thermal steady / structural static / electrostatic / DC conduction -> `StationaryResults`
   * - Thermal transient / structural transient -> `TimeDependentResults` (requires `tlist`)
   * - Structural modal -> `EigenResults` (pass frequency/eigenvalue `[lo, hi]` range)
   */
  solve(
    tlistOrRange?: number[] | [number, number]
  ): StationaryResults | TimeDependentResults | EigenResults {
    return solveFEModel(this, tlistOrRange);
  }

  /**
   * Perform modal / Craig-Bampton model-order reduction (mirrors MATLAB `reduce(model, ...)`),
   * returning a {@link ReducedStructuralModel} or {@link ReducedThermalModel}.
   */
  reduce(options?: PDEReduceOptions): ReducedStructuralModel | ReducedThermalModel {
    return reducePDEModel(this, options);
  }
}

/**
 * Create a unified physics {@link FEModel} for thermal, structural,
 * electromagnetic, or general finite-element analysis (MATLAB `femodel`).
 */
export function femodel(options?: FEModelOptions): FEModel {
  return new FEModel(options);
}
