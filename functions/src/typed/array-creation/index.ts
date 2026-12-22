/**
 * Array creation, grid generation, shaped fill, matrix builder, and array coercion
 * utilities matching NumPy, MATLAB, and PTC Mathcad conventions (`#1604`).
 *
 * Dtype/Fortran-order NumPy rows (`astype`, `asfortranarray`, `asanyarray`) are
 * intentionally omitted here: `Tensor` dtype casting is tracked separately in `#1707`,
 * JavaScript/MathTS uses row-major storage only, and plain arrays have no ndarray
 * subclass passthrough concept.
 *
 * @packageDocumentation
 */

export {
  linspace,
  logspace,
  geomspace,
  arange,
  logpts,
  freqspace,
  type LinspaceOptions,
  type LogspaceOptions,
  type GeomspaceOptions,
  type FreqspaceFlag,
  type FreqspaceMeshgridResult,
} from './ranges.js';

export {
  meshgrid,
  ndgrid,
  indices,
  fromfunction,
  type MeshgridIndexing,
  type MeshgridOptions,
  type IndicesOptions,
} from './grids.js';

export { full, empty, fullLike, onesLike, zerosLike, emptyLike } from './fills.js';

export { eyeMatrix as eye, tri, diagflat, diagMatrix, repmat, repelem, block } from './matrices.js';

export {
  array,
  asarray,
  asarrayChkfinite,
  ascontiguousarray,
  copyArray,
  copyArray as copy,
  type ArrayCoercionOptions,
} from './coercion.js';

export type {
  ArrayCreationInput,
  ArrayConvertibleMatrix,
  NestedConvertibleTensor,
  NestedValues,
  NumericTypedArray,
} from './helpers.js';
