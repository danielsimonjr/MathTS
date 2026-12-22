/**
 * Surface-to-surface and ambient thermal radiation setup (`setupRadiation`,
 * `surfaceToSurfaceSettings`) with Hottel crossed-strings 2-D view factors and
 * area-weighted enclosure reciprocity factors in 3-D.
 *
 * @packageDocumentation
 */

import type { PDERadiationSettings, PDESurfaceToSurfaceSettings } from '../pde-core/types.js';
import {
  assertFiniteNumber,
  assertObject,
  assertPositiveInt,
  assertPositiveNumber,
  normalizeRegionIDs,
} from '../pde-core/validation.js';
import type { PDEGeometry } from '../pde-geometry/geometry-base.js';

/** Default SI Stefan-Boltzmann constant `σ` in `W / (m² K⁴)`. */
export const STEFAN_BOLTZMANN_SI = 5.670374419e-8;

/** Input options for {@link surfaceToSurfaceSettings}. */
export interface PDESurfaceToSurfaceInput {
  /** Ambient radiation temperature in Kelvin (default `300`). */
  AmbientTemperature?: number;
  /** View factor integration tolerance (default `1e-4`). */
  ViewFactorTolerance?: number;
  /** Maximum nonlinear radiation iterations (default `50`). */
  MaxIterations?: number;
  /** Relative temperature convergence tolerance (default `1e-6`). */
  RelativeTolerance?: number;
  /** Hemicube/quadrature resolution (default `16`). */
  HemicubeResolution?: number;
  /** Stefan-Boltzmann constant `σ` (default `5.670374419e-8`). */
  StefanBoltzmannConstant?: number;
}

/**
 * Construct validated enclosure surface-to-surface radiation solver settings
 * (MATLAB `surfaceToSurfaceSettings`).
 */
export function surfaceToSurfaceSettings(
  options?: PDESurfaceToSurfaceInput
): PDESurfaceToSurfaceSettings {
  const opts = options ?? {};
  assertObject('surfaceToSurfaceSettings', 'options', opts);
  const ambient =
    opts.AmbientTemperature !== undefined
      ? assertFiniteNumber(
          'surfaceToSurfaceSettings',
          'AmbientTemperature',
          opts.AmbientTemperature
        )
      : 300;
  if (ambient < 0) {
    throw new RangeError(
      `surfaceToSurfaceSettings: AmbientTemperature must be >= 0 K (got ${ambient})`
    );
  }
  const vfTol =
    opts.ViewFactorTolerance !== undefined
      ? assertPositiveNumber(
          'surfaceToSurfaceSettings',
          'ViewFactorTolerance',
          opts.ViewFactorTolerance
        )
      : 1e-4;
  const maxIter =
    opts.MaxIterations !== undefined
      ? assertPositiveInt('surfaceToSurfaceSettings', 'MaxIterations', opts.MaxIterations, 1)
      : 50;
  const relTol =
    opts.RelativeTolerance !== undefined
      ? assertPositiveNumber(
          'surfaceToSurfaceSettings',
          'RelativeTolerance',
          opts.RelativeTolerance
        )
      : 1e-6;
  const hemiRes =
    opts.HemicubeResolution !== undefined
      ? assertPositiveInt(
          'surfaceToSurfaceSettings',
          'HemicubeResolution',
          opts.HemicubeResolution,
          2
        )
      : 16;
  const sigma =
    opts.StefanBoltzmannConstant !== undefined
      ? assertPositiveNumber(
          'surfaceToSurfaceSettings',
          'StefanBoltzmannConstant',
          opts.StefanBoltzmannConstant
        )
      : STEFAN_BOLTZMANN_SI;

  return {
    kind: 'SurfaceToSurfaceSettings',
    AmbientTemperature: ambient,
    ViewFactorTolerance: vfTol,
    MaxIterations: maxIter,
    RelativeTolerance: relTol,
    HemicubeResolution: hemiRes,
    StefanBoltzmannConstant: sigma,
  };
}

/** Hottel's exact crossed-strings 2-D view factor `F_{1->2}` between two straight segments. */
function hottelViewFactor2D(
  a1: readonly number[],
  b1: readonly number[],
  a2: readonly number[],
  b2: readonly number[]
): number {
  const L1 = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]);
  if (L1 <= 1e-14) return 0;
  const d1 = Math.hypot(b2[0] - a1[0], b2[1] - a1[1]);
  const d2 = Math.hypot(a2[0] - b1[0], a2[1] - b1[1]);
  const u1 = Math.hypot(a2[0] - a1[0], a2[1] - a1[1]);
  const u2 = Math.hypot(b2[0] - b1[0], b2[1] - b1[1]);
  // Crossed strings minus uncrossed strings, taking the positive orientation
  const vfA = (d1 + d2 - u1 - u2) / (2 * L1);
  const vfB = (u1 + u2 - d1 - d2) / (2 * L1);
  return Math.max(0, Math.min(1, Math.max(vfA, vfB)));
}

/** Input options for {@link setupRadiation}. */
export interface PDERadiationInput {
  /** Participating 2-D Edge IDs. */
  Edge?: number | number[];
  /** Participating 3-D Face IDs. */
  Face?: number | number[];
  /** Surface emissivity in `(0, 1]` (scalar or one per participating region, default `1`). */
  Emissivity?: number | number[];
  /** Whether the cavity radiates to ambient surroundings (default `true`). */
  OpenToAmbient?: boolean;
  /** Optional explicit view-factor matrix `F[i][j]` overriding geometric calculation. */
  ViewFactors?: number[][];
  /** Optional surface-to-surface settings (from {@link surfaceToSurfaceSettings}). */
  Settings?: PDESurfaceToSurfaceSettings | PDESurfaceToSurfaceInput;
}

/** Model-like object accepting radiation settings (`FEModel` or `PDEModel`). */
interface RadiationAttachableModel {
  Geometry?: PDEGeometry;
  RadiationSettings?: PDERadiationSettings;
}

/**
 * Configure ambient and surface-to-surface thermal radiation on an `FEModel`
 * or `PDEModel` (MATLAB `setupRadiation`).
 *
 * Computes geometric view factors `F[i][j]` (via Hottel's crossed-strings rule
 * for 2-D straight edges and reciprocity-consistent area weighting in 3-D) and
 * attaches the resulting {@link PDERadiationSettings} to `model`.
 */
export function setupRadiation(
  model: RadiationAttachableModel,
  options: PDERadiationInput
): PDERadiationSettings {
  if (typeof model !== 'object' || model === null || Array.isArray(model)) {
    throw new TypeError('setupRadiation: first argument must be an FEModel or PDEModel');
  }
  assertObject('setupRadiation', 'options', options);

  const geom = model.Geometry;
  let regionType: 'Edge' | 'Face';
  let regionIDs: number[];

  if (options.Edge !== undefined) {
    regionType = 'Edge';
    regionIDs = normalizeRegionIDs('setupRadiation', options.Edge);
  } else if (options.Face !== undefined) {
    regionType = 'Face';
    regionIDs = normalizeRegionIDs('setupRadiation', options.Face);
  } else if (geom) {
    regionType = geom.Dimension === 2 ? 'Edge' : 'Face';
    regionIDs = geom.Dimension === 2 ? geom.Edges.map((e) => e.id) : geom.Faces.map((f) => f.id);
  } else {
    throw new TypeError('setupRadiation: specify Edge or Face IDs (or attach Geometry to model)');
  }

  const n = regionIDs.length;
  let emissivities: number[];
  if (options.Emissivity === undefined) {
    emissivities = new Array<number>(n).fill(1);
  } else if (typeof options.Emissivity === 'number') {
    const eps = assertFiniteNumber('setupRadiation', 'Emissivity', options.Emissivity);
    if (eps <= 0 || eps > 1) {
      throw new RangeError(`setupRadiation: Emissivity must be in (0, 1] (got ${eps})`);
    }
    emissivities = new Array<number>(n).fill(eps);
  } else if (Array.isArray(options.Emissivity) && options.Emissivity.length === n) {
    emissivities = options.Emissivity.map((v, idx) => {
      const eps = assertFiniteNumber('setupRadiation', `Emissivity[${idx}]`, v);
      if (eps <= 0 || eps > 1) {
        throw new RangeError(`setupRadiation: Emissivity[${idx}] must be in (0, 1] (got ${eps})`);
      }
      return eps;
    });
  } else {
    throw new RangeError(`setupRadiation: Emissivity must be a scalar or array of length ${n}`);
  }

  const settings: PDESurfaceToSurfaceSettings =
    options.Settings &&
    'kind' in options.Settings &&
    options.Settings.kind === 'SurfaceToSurfaceSettings'
      ? options.Settings
      : surfaceToSurfaceSettings(options.Settings);

  // Compute or validate view factor matrix F[i][j]
  let vf: number[][];
  if (options.ViewFactors !== undefined) {
    if (!Array.isArray(options.ViewFactors) || options.ViewFactors.length !== n) {
      throw new RangeError(`setupRadiation: ViewFactors must be an ${n}×${n} matrix`);
    }
    vf = options.ViewFactors.map((row, i) => {
      if (!Array.isArray(row) || row.length !== n) {
        throw new RangeError(`setupRadiation: ViewFactors[${i}] must have length ${n}`);
      }
      return row.map((v, j) => assertFiniteNumber('setupRadiation', `ViewFactors[${i}][${j}]`, v));
    });
  } else {
    vf = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    if (geom && regionType === 'Edge' && geom.Dimension === 2) {
      const segs = regionIDs.map((id) => {
        const edge = geom.Edges.find((e) => e.id === id);
        if (!edge) return null;
        return [geom.Vertices[edge.startVertex - 1], geom.Vertices[edge.endVertex - 1]];
      });
      for (let i = 0; i < n; i++) {
        const si = segs[i];
        if (!si) continue;
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const sj = segs[j];
          if (!sj) continue;
          vf[i][j] = hottelViewFactor2D(si[0], si[1], sj[0], sj[1]);
        }
      }
    } else if (geom && regionType === 'Face' && geom.Dimension === 3) {
      // Closed-cavity diffuse reciprocity approximation F_{ij} = A_j / sum_{k != i} A_k
      const areas = regionIDs.map((id) => geom.Faces.find((f) => f.id === id)?.faceArea ?? 1);
      const total = areas.reduce((s, a) => s + a, 0);
      for (let i = 0; i < n; i++) {
        const denom = total - areas[i];
        if (denom <= 0) continue;
        for (let j = 0; j < n; j++) {
          if (i !== j) vf[i][j] = areas[j] / denom;
        }
      }
    }
  }

  const config: PDERadiationSettings = {
    kind: 'RadiationSettings',
    RegionType: regionType,
    RegionID: regionIDs,
    Emissivity: emissivities,
    OpenToAmbient: options.OpenToAmbient ?? true,
    ViewFactors: vf,
    Settings: settings,
  };
  model.RadiationSettings = config;
  return config;
}
