import { isFlatNumberArray } from '@danielsimonjr/mathts-matrix/internal';
import { factory } from '@danielsimonjr/mathts-core/internal';
import { realScale, type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  BigNumber,
  isFraction,
  pairwiseSum,
  pairwiseDot,
  squareSumsKeepDigits,
} from '@danielsimonjr/mathts-core';
import { typedArrayPairToNumbers } from './numeric-data.js';
import { corrExtended, type CorrOptions } from './descriptive-measures/reduction-extensions.js';

// Type definitions for corr
interface MatrixType {
  toArray(): unknown[];
}

/**
 * A value above this magnitude can make the sum of the list leave the double range (two values
 * near Number.MAX_VALUE do). 2^500 is far below Number.MAX_VALUE (just under 2^1024) and far
 * above the values that need no scale, so a list of ordinary values is never scaled.
 */
const MEAN_SCALE_LIMIT = 2 ** 500;

/**
 * The values divided by an exact power of 2 when one of them is above MEAN_SCALE_LIMIT in
 * magnitude, else the values. The correlation does not change when a list is multiplied by a
 * positive constant, and a list of values near Number.MAX_VALUE has a mean that overflows (#1285).
 */
function scaledForMean(values: number[]): number[] {
  let top = 0;
  for (const v of values) if (Math.abs(v) > top) top = Math.abs(v);
  if (!(top > MEAN_SCALE_LIMIT)) return values;
  const scale = realScale(values);
  return scale === undefined ? values : values.map((v) => scale.down(v) as number);
}

const name = 'corr';
const dependencies = ['typed', 'matrix', 'sqrt', 'sum', 'subtract', 'multiply', 'divide'];

interface CorrDependencies {
  typed: TypedFunction;
  matrix: (arr: unknown[]) => MatrixType;
  sqrt: TypedFunction;
  sum: TypedFunction;
  subtract: TypedFunction;
  multiply: TypedFunction;
  divide: TypedFunction;
}

function buildCorr(
  { typed, matrix, sqrt, sum, subtract, multiply, divide }: CorrDependencies,
  selectedCorrelation?: (left: unknown[], right: unknown[]) => unknown
) {
  const base = typed(name, {
    'Array, Array': function (A: unknown[], B: unknown[]): unknown {
      return _corr(A, B);
    },
    ...(!selectedCorrelation && {
      'Array, Matrix': function (A: unknown[], B: MatrixType): unknown {
        return _corr(A, B.toArray());
      },
      'Matrix, Array': function (A: MatrixType, B: unknown[]): unknown {
        const res = _corr(A.toArray(), B);
        return Array.isArray(res) ? matrix(res) : res;
      },
      'Float64Array, Float64Array': function (A: Float64Array, B: Float64Array): unknown {
        const [a, b] = typedArrayPairToNumbers(A, B);
        return correlation(a, b);
      },
      'Float32Array, Float32Array': function (A: Float32Array, B: Float32Array): unknown {
        const [a, b] = typedArrayPairToNumbers(A, B);
        return correlation(a, b);
      },
    }),
    'Matrix, Matrix': function (A: MatrixType, B: MatrixType): unknown {
      const res = _corr(A.toArray(), B.toArray());
      return Array.isArray(res) ? matrix(res) : res;
    },
  });
  if (selectedCorrelation) return base;
  const isCollection = (v: unknown): boolean =>
    Array.isArray(v) ||
    v instanceof Float64Array ||
    (v !== null && typeof v === 'object' && 'toArray' in v);
  const isPlainObj = (v: unknown): v is CorrOptions =>
    v !== null &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    !ArrayBuffer.isView(v) &&
    !('toArray' in v);
  const corrWithOptions = function corr(...args: unknown[]): unknown {
    if (args.length === 1 && isCollection(args[0])) return corrExtended(args[0]);
    if (args.length === 2 && isCollection(args[0]) && isPlainObj(args[1])) {
      return corrExtended(args[0], undefined, args[1]);
    }
    if (
      args.length === 3 &&
      isCollection(args[0]) &&
      isCollection(args[1]) &&
      isPlainObj(args[2])
    ) {
      return corrExtended(args[0], args[1], args[2]);
    }
    return base(...args);
  };
  return Object.assign(corrWithOptions, base);
  /**
   * Calculate the correlation coefficient between two arrays or matrices.
   * @param {Array | Matrix} A
   * @param {Array | Matrix} B
   * @return {*} correlation coefficient
   * @private
   */
  function _corr(A: unknown[], B: unknown[]): unknown {
    const correlations: unknown[] = [];
    if (Array.isArray(A[0]) && Array.isArray(B[0])) {
      if (A.length !== B.length) {
        throw new SyntaxError('Dimension mismatch. Array A and B must have the same length.');
      }
      for (let i = 0; i < A.length; i++) {
        if ((A[i] as unknown[]).length !== (B[i] as unknown[]).length) {
          throw new SyntaxError(
            'Dimension mismatch. Array A and B must have the same number of elements.'
          );
        }
        correlations.push(correlation(A[i] as unknown[], B[i] as unknown[]));
      }
      return correlations;
    } else {
      if (A.length !== B.length) {
        throw new SyntaxError(
          'Dimension mismatch. Array A and B must have the same number of elements.'
        );
      }
      return correlation(A, B);
    }
  }
  /**
   * The correlation of two deviation lists, and the product of their sums of squares.
   * @param {Array} dX   the deviations of the first list
   * @param {Array} dY   the deviations of the second list
   * @returns {{ r: unknown, product: unknown }} the correlation and the product
   */
  function fromDeviations(dX: unknown[], dY: unknown[]): { r: unknown; product: unknown } {
    const sxy = sum(dX.map((dx: unknown, i: number) => multiply(dx, dY[i])));
    const sxx = sum(dX.map((dx: unknown) => multiply(dx, dx)));
    const syy = sum(dY.map((dy: unknown) => multiply(dy, dy)));
    const product = multiply(sxx, syy);
    const denominator = sqrt(product);
    const r =
      isFraction(sxy) && typeof denominator === 'number'
        ? sxy.valueOf() / denominator
        : divide(sxy, denominator);
    return { r, product };
  }

  /**
   * `true` when the product of the sums of squares is finite and not 0, or when its type has
   * no range (Complex, Fraction). An infinite product gives a finite r of 0, so r is not the test.
   * @param {unknown} product   the product of the two sums of squares
   * @returns {boolean} whether the product is in the range of its type
   */
  function productInRange(product: unknown): boolean {
    const finite = isFiniteReal(product);
    if (finite === undefined) return true;
    if (!finite) return false;
    return typeof product === 'number' ? product !== 0 : !(product as BigNumber).isZero();
  }

  /** `false` for a number or BigNumber that is NaN or infinite, else `true` or `undefined`. */
  function isFiniteReal(r: unknown): boolean | undefined {
    if (typeof r === 'number') return Number.isFinite(r);
    if (r instanceof BigNumber) return r.isFinite();
    return undefined;
  }

  function correlation(A: unknown[], B: unknown[]): unknown {
    if (selectedCorrelation) return selectedCorrelation(A, B);
    const n = A.length;

    // Numerically stable TWO-PASS Pearson correlation. The previous one-pass "computational
    // formula" (n·ΣXY − ΣX·ΣY over sqrt of the analogous variance terms) catastrophically
    // cancels when the data has a large mean: it subtracts two ~equal ~1e28 quantities, so
    // corr of two ~1e9 series returned 52 (impossible: |corr| ≤ 1) for a true value of −1.
    // Centering by the mean first removes the cancellation entirely. (The old WASM kernel used
    // the same one-pass formula and is retired for correlation.)
    if (isFlatNumberArray(A) && isFlatNumberArray(B)) {
      const x = scaledForMean(A);
      const y = scaledForMean(B);
      const meanX = pairwiseSum(x) / n;
      const meanY = pairwiseSum(y) / n;
      const dX = new Float64Array(n);
      const dY = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        dX[i] = x[i] - meanX;
        dY[i] = y[i] - meanY;
      }
      const sxy = pairwiseDot(dX, dY);
      const sxx = pairwiseDot(dX, dX);
      const syy = pairwiseDot(dY, dY);
      const product = sxx * syy;
      const r = sxy / Math.sqrt(product);
      // Each sum keeps its digits (a sum below SQUARES_SAFE_MIN can hold subnormal squares, also
      // when the product of the two sums is normal: #1280) and the product is a positive normal
      // double: no square left the range.
      if (squareSumsKeepDigits(sxx, syy)) return r;
      // The squares or their product left the range of a double (#1257, #1280). An infinite
      // product gives a finite r of 0, so r is not the test. The correlation does not change when each
      // deviation list is divided by an exact power of 2. A constant list has no scale and
      // keeps the plain NaN.
      const sx = realScale(Array.from(dX));
      const sy = realScale(Array.from(dY));
      if (sx === undefined || sy === undefined) return r;
      for (let i = 0; i < n; i++) {
        dX[i] = sx.down(dX[i]) as number;
        dY[i] = sy.down(dY[i]) as number;
      }
      return pairwiseDot(dX, dY) / Math.sqrt(pairwiseDot(dX, dX) * pairwiseDot(dY, dY));
    }

    // Generic fallback (BigNumber/Complex/Fraction): the same stable two-pass via typed operators.
    const meanX = divide(sum(A), n);
    const meanY = divide(sum(B), n);
    const dX = A.map((x: unknown) => subtract(x, meanX));
    const dY = B.map((y: unknown) => subtract(y, meanY));
    const plain = fromDeviations(dX, dY);
    if (productInRange(plain.product)) return plain.r;
    // A square left the range of the type (#1257). The correlation does not change when each
    // deviation list is divided by an exact scale.
    const sx = realScale(dX);
    const sy = realScale(dY);
    if (sx === undefined || sy === undefined) return plain.r;
    return fromDeviations(
      dX.map((v: unknown) => sx.down(v as number)),
      dY.map((v: unknown) => sy.down(v as number))
    ).r;
  }
}

export const createCorr = /* #__PURE__ */ factory(name, dependencies, (deps: CorrDependencies) =>
  buildCorr(deps)
);

export const createSelectedCorr = /* #__PURE__ */ factory(
  name,
  [...dependencies, 'add', 'mean', 'pow'],
  (deps: CorrDependencies & { add: TypedFunction; pow: TypedFunction }) =>
    buildCorr(deps, (left, right) => {
      // mathjs computes each row's power with pow([], 2), which throws this for an empty row (#2669).
      const isEmptyRow = (row: unknown) => Array.isArray(row) && row.length === 0;
      if (left.some(isEmptyRow) || right.some(isEmptyRow)) {
        throw new Error('For A^b, A must be 2 dimensional (A has 1 dimensions)');
      }
      const { multiply, pow, subtract, sum } = deps;
      const count = left.length;
      const leftTotal = sum(left);
      const rightTotal = sum(right);
      const productTotal = left.reduce<unknown>(
        (total, value, index) => deps.add(total, multiply(value, right[index])),
        0
      );
      const centeredSquares = (values: unknown[], total: unknown) =>
        subtract(multiply(count, sum(values.map((value) => pow(value, 2)))), pow(total, 2));
      return deps.divide(
        subtract(multiply(count, productTotal), multiply(leftTotal, rightTotal)),
        deps.sqrt(multiply(centeredSquares(left, leftTotal), centeredSquares(right, rightTotal)))
      );
    })
);
