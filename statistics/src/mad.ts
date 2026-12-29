import { isFraction } from '@danielsimonjr/mathts-core';
import { factory } from '@danielsimonjr/mathts-core/internal';
import { medianInPlace, type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { flattenForStatistics } from './numeric-data.js';
import { hasNativeMedianKernel } from './median.js';
import { madWithOptions, type MadOptions } from './descriptive-measures/reduction-extensions.js';
import {
  isFloatTyped,
  type FloatTyped,
  type VectorMatrix,
  reductionError as improveErrorMessage,
} from '@danielsimonjr/mathts-matrix/internal';

// Type definitions for mad
interface MatrixType {
  valueOf(): unknown[] | unknown[][];
}

interface MadDependencies {
  typed: TypedFunction;
  abs: TypedFunction;
  map: TypedFunction;
  median: TypedFunction;
  subtract: TypedFunction;
}

const name = 'mad';
const dependencies = ['typed', 'abs', 'map', 'median', 'subtract'];

export const createMad = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, abs, map, median, subtract }: MadDependencies) => {
    // Other hosts (including MathJS compatibility) inject a median with their
    // own ordering and midpoint rules. Use it for both selections in that case.
    const useNumericKernel = hasNativeMedianKernel(median);

    /**
     * Compute the median absolute deviation (or mean absolute deviation via `{ center: 'mean' }`)
     * of a matrix or list of values. Pass `{ scale: 'normal' }` for SciPy normal-consistent scaling.
     *
     * @param {Array | Matrix} array A single matrix or multiple scalar values.
     * @return {*} The median (or mean) absolute deviation.
     */
    return typed(name, {
      'Array | Matrix': (array: unknown[] | MatrixType): number => _mad(array) as number,
      'Float64Array | Float32Array': (array: FloatTyped): number => _mad(array) as number,
      'Array | Matrix, Object': (array: unknown[] | MatrixType, opts: MadOptions): number =>
        madWithOptions(array as readonly number[] | VectorMatrix, opts),
      'Float64Array | Float32Array, Object': (array: FloatTyped, opts: MadOptions): number =>
        madWithOptions(array as Float64Array, opts),

      // mad(a, b, c, d, ...)
      '...': function (args: unknown[]): unknown {
        return _mad(args);
      },
    });

    /**
     * Fast plain-number MAD on a flat `number[]` / `Float32Array` / `Float64Array`: copies into
     * one `Float64Array`, finds the median in place via `medianInPlace`, overwrites the buffer
     * with `|x - med|`, and selects the median again — avoiding per-element typed-function
     * `map`/`abs`/`subtract` dispatches. Returns `undefined` for non-numeric or nested inputs.
     */
    function madFlatNumbers(values: ArrayLike<unknown>): number | undefined {
      const n = values.length;
      if (n === 0) return NaN;
      const work = new Float64Array(n);
      let sawNaN = false;
      for (let i = 0; i < n; i++) {
        const v = values[i];
        if (typeof v !== 'number') return undefined;
        if (v !== v) sawNaN = true;
        work[i] = v;
      }
      if (sawNaN) return NaN;
      const med = medianInPlace(work);
      if (!Number.isFinite(med)) return undefined;
      for (let i = 0; i < n; i++) {
        const d = Math.abs(work[i] - med);
        if (d !== d) return NaN;
        work[i] = d;
      }
      return medianInPlace(work);
    }

    /**
     * Calculate the median absolute deviation
     * @param {Array | Matrix} array - Input array or matrix
     * @return {number | BigNumber | Complex | Unit} The median absolute deviation
     * @private
     */
    function _mad(array: unknown[] | MatrixType | FloatTyped): unknown {
      if (useNumericKernel && (isFloatTyped(array) || Array.isArray(array))) {
        const fast = madFlatNumbers(array);
        if (fast !== undefined) return fast;
      }

      const flat = flattenForStatistics(array);

      if (flat.length === 0) {
        return NaN;
      }

      if (useNumericKernel) {
        const fastFlat = madFlatNumbers(flat);
        if (fastFlat !== undefined) return fastFlat;
      }

      try {
        const med = median(flat);
        const result = median(
          map(flat, function (value: unknown): unknown {
            return abs(subtract(value, med));
          })
        );
        return isFraction(result) &&
          result.denominator === 1n &&
          flat.every((v) => typeof v === 'bigint')
          ? result.numerator
          : result;
      } catch (err) {
        if (err instanceof TypeError && err.message.includes('median')) {
          throw new TypeError(err.message.replace('median', 'mad'), { cause: err });
        } else {
          throw improveErrorMessage(err, 'mad', undefined);
        }
      }
    }
  }
);
