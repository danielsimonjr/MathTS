/** @danielsimonjr/mathts-plot — headless SVG 2D/3D plotting for MathTS. */
// Injected at build time by tsdown's `define` (see tsdown.config.ts) from this
// package's package.json version, so VERSION can never drift.
// Source execution (Bun `paths` / docs:functions) falls back to globalThis.
declare const __PKG_VERSION__: string;
export const VERSION: string = readDefinedPkgVersion();

function readDefinedPkgVersion(): string {
  try {
    return __PKG_VERSION__;
  } catch (error) {
    if (error instanceof ReferenceError) {
      const injected = (globalThis as Record<string, unknown>)[['__PKG', 'VERSION__'].join('_')];
      if (typeof injected === 'string') return injected;
    }
    throw error;
  }
}

export type { Data, PlotOptions, AxisSpec, Layer2D } from './render/types.js';
export { plot, toTikZ } from './charts/plot.js';
export { update } from './charts/update.js';
export { line, scatter, bar, area, step, errorbar, quiver } from './charts/marks2d.js';
export { histogram } from './charts/histogram.js';
export { heatmap } from './charts/heatmap.js';
export { contour } from './charts/contour.js';
export { overlay } from './charts/overlay.js';
export { surface } from './three/surface.js';
export { scatter3d, curve3d } from './three/points3d.js';
export { polar } from './charts/polar.js';
export type { PolarData, PolarFunction, PolarOptions, PolarSeries } from './charts/polar.js';
export { graphPlot, type GraphPlotOptions } from './charts/graph-plot.js';
export {
  createMesh,
  createSpace,
  pol2xy,
  xy2pol,
  cyl2xyz,
  xyz2cyl,
  sph2xyz,
  xyz2sph,
} from '@danielsimonjr/mathts-functions';
export type {
  Coord2Input,
  Coord2Tuple,
  Coord3Input,
  Coord3Tuple,
  CoordinateMap3D,
  CreateMeshOptions,
  CreateSpaceOptions,
  MeshCallbackReturn,
  MeshFunction,
  MeshFunctionTuple,
  MeshResult,
  ParametricTriple,
  SpaceCurveFunction,
  SpaceCurveFunctionTuple,
  SpaceResult,
} from '@danielsimonjr/mathts-functions';
export { viridis } from './render/palette.js';

// #1667: control-system charts
export { bodePlot, nicholsPlot, nyquistPlot, poleZeroPlot } from './charts/control-plots.js';
export type {
  BodePlotLayout,
  BodePlotOptions,
  ChartGridChoice,
  ControlLayerStyle,
  FeedbackSectorStyle,
  FrequencyPlotOptions,
  NicholsPlotOptions,
  NyquistPlotOptions,
  PoleZeroMarker,
  PoleZeroPlotOptions,
} from './charts/control-plots.js';
