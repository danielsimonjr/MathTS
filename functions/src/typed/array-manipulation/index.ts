/**
 * Array stacking, splitting, reshaping, broadcasting, flipping, rolling,
 * padding, and editing utilities matching NumPy 2.5.5 and MATLAB R2026b
 * conventions (`#1611` / `FN-ARR-5`).
 *
 * MathJS-compatible `concat`, `squeeze`, `resize`, `reshape`, `flatten`, and
 * `transpose` remain untouched. Native 0-based axis conventions are used across
 * all exports (subtract `1` from MATLAB 1-based dimension indices for `cat`,
 * `permute`, `ipermute`, `circshift`, `paddata`, and `trimdata`).
 *
 * @packageDocumentation
 */

export {
  concatenate,
  cat as arrayCat,
  hstack,
  vstack,
  dstack,
  horzcat as arrayHorzcat,
  vertcat,
  columnStack,
  stack,
} from './stacking.js';

export { arraySplit, splitArray, hsplit, vsplit, dsplit, unstack } from './splitting.js';

export {
  expandDims,
  squeezeAxis,
  atleast1d,
  atleast2d,
  atleast3d,
  ravel,
  permuteDims,
  permuteArray,
  ipermute,
  matrixTranspose,
  swapaxes,
  moveaxis,
  rollaxis,
  shiftdim,
  type ArrayRavelOrder,
  type ShiftdimResult,
} from './reshaping.js';

export {
  broadcastShapes,
  broadcastTo,
  broadcastArrays,
  bsxfun,
  copyto,
  type CopytoOptions,
} from './broadcasting.js';

export { flip, fliplr, flipud, rot90, roll, circshift, repeat, tile } from './rearranging.js';

export {
  pad,
  paddata,
  trimdata,
  resizeArray,
  trimZeros,
  type ArrayPadMode,
  type ArrayPadReflectType,
  type ArrayPadFunc,
  type ArrayPadOptions,
  type PaddataPattern,
  type PaddataSide,
  type PaddataOptions,
  type TrimdataOptions,
  type ResizeArrayOptions,
  type TrimZerosMode,
} from './padding.js';

export {
  appendArray,
  insertArray,
  deleteArrayElements,
  head,
  tail,
  isuniform,
  type IsUniformOptions,
  type IsUniformResult,
} from './editing.js';

export type {
  ArrayManipulationInput,
  ArrayManipulationOutput,
  ArrayManipulationScalar,
} from './helpers.js';
