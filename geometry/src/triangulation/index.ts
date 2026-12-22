/**
 * Triangulation and AlphaShape module barrel.
 *
 * @packageDocumentation
 */

export {
  Triangulation,
  DelaunayTriangulation,
  triangulation,
  edges,
  freeBoundary,
  faceNormal,
  vertexNormal,
  featureEdges,
  incenter,
  circumcenter,
  pointLocation,
  tsearchn,
  nearestvertex,
  vertexAttachments,
  edgeAttachments,
  barycentricToCartesian,
  triangulationIsConnected,
  type CentersAndRadii,
  type PointLocationResult,
  type TsearchnResult,
  type NearestVertexResult,
} from './triangulation.js';
export {
  AlphaShape,
  alphaSpectrum,
  alphaTriangulation,
  criticalAlpha,
  boundaryFacets,
  inShape,
  type AlphaShapeLike,
  type CriticalAlphaType,
} from './alpha-shape-obj.js';
