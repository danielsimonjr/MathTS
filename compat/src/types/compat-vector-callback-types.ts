import type { filter, forEach, map } from '@danielsimonjr/mathts-functions';
import type { MathNumericType, MathType } from './collection-types.js';

/** Arguments supplied to a callback while traversing a numeric vector. */
export type VectorCallback<T, R> = (value: T, index: number[], vector: T[]) => R;

/** Mapping a numeric vector yields one callback result per input element. */
export type CompatVectorMap = (<T extends MathNumericType, R extends MathType | string>(
  vector: T[],
  callback: VectorCallback<T, R>
) => R[]) &
  typeof map;

/** Filtering a numeric vector keeps the element type of the input. */
export type CompatVectorFilter = (<T extends MathNumericType>(
  vector: T[],
  predicate: VectorCallback<T, boolean>
) => T[]) &
  typeof filter;

/** A visitor receives the numeric element, its index, and the original vector. */
export type CompatVectorForEach = (<T extends MathNumericType>(
  vector: T[],
  visit: VectorCallback<T, void>
) => void) &
  typeof forEach;
