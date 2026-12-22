import { factory } from '@danielsimonjr/mathts-core/internal';
import {
  type TypedFunction,
  factoryChecks,
  factoryTypeOf as typeOf,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { flattenForStatistics } from './numeric-data.js';
import { modeWithOptions, type ModeOptions } from './descriptive-measures/reduction-extensions.js';
import { type FloatTyped } from '@danielsimonjr/mathts-matrix/internal';

const { isMatrix } = factoryChecks;

// Type definitions for mode
interface MatrixType {
  valueOf(): unknown[] | unknown[][];
}

interface ModeDependencies {
  typed: TypedFunction;
  isNaN: TypedFunction;
  isNumeric: (value: unknown) => boolean;
}

const name = 'mode';
const dependencies = ['typed', 'isNaN', 'isNumeric'];

export const createMode = /* #__PURE__ */ factory(name, dependencies, (deps: ModeDependencies) =>
  buildMode(deps, true)
);

export const createCompatMode = /* #__PURE__ */ factory(
  name,
  dependencies,
  (deps: ModeDependencies) => buildMode(deps, false)
);

function buildMode(
  { typed, isNaN: mathIsNaN, isNumeric }: ModeDependencies,
  includeMathTSExtensions: boolean
) {
  /**
   * Computes the mode of a set of numbers or a list with values(numbers or characters).
   * If there are multiple modes, it returns a list of those values.
   *
   * Pass `{ matlab: true }` or `{ single: true }` for MATLAB smallest-mode + frequency/ties output.
   *
   * @param {... *} args  A single matrix or multiple scalar values
   * @return {*} The mode of all values
   */
  return typed(name, {
    'Array | Matrix': (values: unknown[] | MatrixType): number[] | number =>
      _mode(values) as number[] | number,
    ...(includeMathTSExtensions && {
      'Float64Array | Float32Array': (values: FloatTyped): number[] | number =>
        _mode(values) as number[] | number,
      'Array | Matrix, Object': (values: unknown[] | MatrixType, opts: ModeOptions): unknown =>
        modeWithOptions(values, opts),
      'Float64Array | Float32Array, Object': (values: FloatTyped, opts: ModeOptions): unknown =>
        modeWithOptions(values, opts),
    }),

    '...': function (args: unknown[]): unknown {
      return _mode(args);
    },
  });

  /**
   * Calculates the mode in an 1-dimensional array
   * @param {Array | Matrix} values - Input values
   * @return {Array} mode
   * @private
   */
  function _mode(values: unknown[] | MatrixType | FloatTyped): unknown {
    const flat = flattenForStatistics(values);
    const num = flat.length;
    if (num === 0) {
      if (includeMathTSExtensions) return NaN;
      throw new Error('Cannot calculate mode of an empty array');
    }

    const count: Record<string, number> = {};
    let mode: unknown[] = [];
    let max = 0;
    for (let i = 0; i < flat.length; i++) {
      const value = flat[i];

      // A Matrix value would reach the NaN test below, and `isNaN(matrix)` is a Matrix, which
      // is truthy: the false message "array containing NaN values" (#964).
      if (includeMathTSExtensions && isMatrix(value)) {
        // `.type` is the mathjs type name ('DenseMatrix'); the class name is 'BridgeDenseMatrix'.
        const kind = (value as { type?: unknown }).type;
        throw new TypeError(
          'Cannot calculate mode, unexpected type of argument (type: ' +
            (typeof kind === 'string' ? kind : typeOf(value)) +
            ')'
        );
      }

      if (isNumeric(value) && mathIsNaN(value)) {
        throw new Error('Cannot calculate mode of an array containing NaN values');
      }

      if (!(String(value) in count)) {
        count[String(value)] = 0;
      }

      count[String(value)]++;

      if (count[String(value)] === max) {
        mode.push(value);
      } else if (count[String(value)] > max) {
        max = count[String(value)];
        mode = [value];
      }
    }
    return mode;
  }
}
