/**
 * The mathjs 15.3.0 linear-algebra functions of the compat package (#1791, #1843), as the
 * named exports and as the entries of a `create(all)` instance.
 *
 * Every function is a function of the mathjs linear-algebra scope (`scope.ts`), behind the
 * error boundary of `error-mapping.ts`. A matrix of `@danielsimonjr/mathts-matrix` becomes the
 * compat matrix of the same data and storage first (#1853).
 */
import { isDenseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import { isCompatWrappedMatrix, promoteToCompatMatrix } from '../compat-matrix-model.js';
import { toMathjsError } from '../error-mapping.js';
import { compatMatrixConstructors } from '../instance-symbols.js';
import { lazyScopeFunction } from './scope.js';
import {
  isDense,
  isMatrixValue,
  isSparse,
  type DenseCtor,
  type Fn,
  type SparseCtor,
} from './types.js';

const DenseClass = compatMatrixConstructors.DenseMatrix as unknown as DenseCtor;
const SparseClass = compatMatrixConstructors.SparseMatrix as unknown as SparseCtor;

/** The names that the scope serves on the compat surface. */
export const LINALG_NAMES = [
  'cross',
  'ctranspose',
  'det',
  'divide',
  'dot',
  'eigs',
  'expm',
  'inv',
  'kron',
  'lsolve',
  'lsolveAll',
  'lup',
  'lusolve',
  'lyap',
  'multiply',
  'norm',
  'pinv',
  'pow',
  'qr',
  'rotate',
  'rotationMatrix',
  'schur',
  'slu',
  'sqrtm',
  'sylvester',
  'trace',
  'transpose',
  'usolve',
  'usolveAll',
] as const;

/** One of {@link LINALG_NAMES}. */
export type LinalgName = (typeof LINALG_NAMES)[number];

/**
 * True for a matrix of `@danielsimonjr/mathts-matrix`: the native class, not a mathjs Matrix.
 * mathjs has no such class; the compat package converts it to the compat matrix of the same
 * data and storage, and the call then takes the mathjs path (#1853).
 */
export function isNativeMatrix(value: unknown): boolean {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  if (Reflect.get(value, 'isMatrix') === true) return false;
  return isDenseMatrix(value) || isSparseMatrix(value);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
  );
}

/**
 * Applies `finish` to a result and, for a result with parts, to each part: the fields of a
 * decomposition (`{ L, U, p }`, `{ Q, R }`, `{ U, T }`, `{ values, eigenvectors }`) and the
 * `{ value, vector }` pairs of `eigs`. The result object itself is kept, with its `toString`
 * and, for `eigs`, its non-enumerable `vectors` accessor.
 *
 * @param value - The value that a linear-algebra function returned.
 * @param finish - Applied to every value that is not a plain record or a list of them.
 * @returns `value`, or the finished value when `value` has no parts.
 */
export function mapLinalgResult(value: unknown, finish: (part: unknown) => unknown): unknown {
  if (isPlainRecord(value)) {
    for (const key of Object.keys(value)) {
      const part = value[key];
      if (typeof part === 'object' && part !== null) value[key] = mapLinalgResult(part, finish);
    }
    return value;
  }
  if (Array.isArray(value) && isPlainRecord(value[0])) {
    for (let i = 0; i < value.length; i++) value[i] = mapLinalgResult(value[i], finish);
    return value;
  }
  return finish(value);
}

/**
 * A matrix result as a matrix of the compat instance class. Most results already are one;
 * `DenseMatrix.diagonal` and a few sparse constructors of the functions package build the
 * class below it. The parts are handed over as they are: a SparseMatrix keeps its values,
 * row indices and column pointers in the order in which the mathjs algorithm wrote them.
 */
function promoteMatrix(value: unknown): unknown {
  if (isCompatWrappedMatrix(value)) return value;
  if (isSparse(value)) {
    return new SparseClass({
      values: value._values,
      index: value._index,
      ptr: value._ptr,
      size: value._size,
      datatype: value._datatype,
    });
  }
  if (isDense(value)) {
    return new DenseClass({ data: value._data, size: value._size, datatype: value._datatype });
  }
  return promoteToCompatMatrix(value);
}

/**
 * A result part as a matrix of the compat instance class (see {@link promoteMatrix}); an
 * Array of matrices part by part, any other value unchanged.
 */
export function promoteMatrixResult(value: unknown): unknown {
  if (isMatrixValue(value)) return promoteMatrix(value);
  if (Array.isArray(value) && isMatrixValue(value[0])) {
    return value.map((entry) => promoteMatrix(entry));
  }
  return value;
}

const NUMBER_PAIRS: Partial<Record<LinalgName, (a: number, b: number) => number>> = {
  // The product or quotient of two numbers is the JavaScript operator in mathjs
  // (`multiplyScalar` and `divideScalar` of `number, number`), so that pair skips the dispatch.
  multiply: (a, b) => a * b,
  divide: (a, b) => a / b,
};

function build(): Record<LinalgName, Fn> {
  const out: Partial<Record<LinalgName, Fn>> = {};
  for (const name of LINALG_NAMES) {
    const onNumbers = NUMBER_PAIRS[name];
    out[name] = lazyScopeFunction(name, (typedFunction, thisArg, args) => {
      if (onNumbers && args.length === 2) {
        const a = args[0];
        const b = args[1];
        if (typeof a === 'number' && typeof b === 'number') return onNumbers(a, b);
      }
      for (let i = 0; i < args.length; i++) {
        if (isNativeMatrix(args[i])) args[i] = promoteToCompatMatrix(args[i]);
      }
      let result: unknown;
      try {
        result = typedFunction.apply(thisArg, args);
      } catch (error) {
        throw toMathjsError(error);
      }
      return typeof result === 'object' && result !== null
        ? mapLinalgResult(result, promoteMatrixResult)
        : result;
    });
  }
  return out as Record<LinalgName, Fn>;
}

/** The linear-algebra functions, by name. */
export const compatLinalg: Readonly<Record<LinalgName, Fn>> = /* #__PURE__ */ build();
