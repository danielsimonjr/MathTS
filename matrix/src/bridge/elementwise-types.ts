import type { Complex, Fraction, BigNumber, Dual, UnitInstance } from '@danielsimonjr/mathts-core';
/** Scalar input for an element-wise operation. */
export type ElementwiseLeaf =
  number | bigint | Complex | Fraction | BigNumber | UnitInstance | Dual;
/** A typed array with number elements. A Float64Array parameter accepts each of these kinds. */
export type NumberTypedArray =
  | Float64Array
  | Float32Array
  | Int32Array
  | Uint32Array
  | Int16Array
  | Uint16Array
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray;
