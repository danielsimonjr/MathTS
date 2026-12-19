/**
 * The named exports of the mathjs 15.3.0 linear-algebra functions (#1791, #1843): the same
 * functions as the entries of a `create(all)` instance, under the default config.
 *
 * `multiply`, `divide`, `pow` and `norm` are exported with the arithmetic functions
 * (`named-dispatch-exports.ts`): each is the function of the default compat instance, which is
 * the function of this scope.
 *
 * Each export keeps the declared type that the name had before it moved to the mathjs
 * linear-algebra scope, so the typings of the package do not change with the implementation.
 */
import type * as mathFunctions from '@danielsimonjr/mathts-functions';
import type { CollectionMatrix, MathArray, MathCollection } from '../types/collection-types.js';
import type * as shims from '../factories/shims.js';
import { namedMatrixOwners } from '../factories/named-matrix-constructors.js';
import { compatMatrixKind, ownCompatMatrixResult } from '../matrix/compat-matrix-ownership.js';
import { compatLinalg, mapLinalgResult } from './index.js';
import type { Fn } from './types.js';

/** Lower and upper triangular factors with their row permutation. */
export interface LUDecomposition {
  L: MathCollection;
  U: MathCollection;
  p: number[];
}

/**
 * `lsolve` and `usolve` (mathjs 15.3.0 declarations): a matrix system gives a matrix, an array
 * system an array, whatever the right-hand side is. Both runtimes return that container. A
 * value whose type is not known (the named `identity` returns `unknown`) keeps `unknown`.
 */
export type CompatTriangularSolve = {
  (matrix: CollectionMatrix | mathFunctions.BridgeMatrix, b: MathCollection): CollectionMatrix;
  (matrix: MathArray, b: MathCollection): MathArray;
  (matrix: unknown, b: unknown): unknown;
};

/**
 * `lsolveAll` and `usolveAll`: every solution, as matrices for a matrix system and as arrays for
 * an array system (mathjs 15.3.0 declarations; both runtimes return those containers).
 */
export type CompatTriangularSolveAll = {
  (matrix: CollectionMatrix | mathFunctions.BridgeMatrix, b: MathCollection): CollectionMatrix[];
  (matrix: MathArray, b: MathCollection): MathArray[];
  (matrix: unknown, b: unknown): unknown[];
};

/** `lusolve`: as {@link CompatTriangularSolve}; a decomposition from `lup` or `slu` gives a matrix. */
export type CompatLusolve = {
  (
    matrix: CollectionMatrix | mathFunctions.BridgeMatrix,
    b: MathCollection,
    order?: number,
    threshold?: number
  ): CollectionMatrix;
  (matrix: MathArray, b: MathCollection, order?: number, threshold?: number): MathArray;
  (decomposition: LUDecomposition, b: MathCollection): CollectionMatrix;
  (matrix: unknown, b: unknown, order?: number, threshold?: number): unknown;
};

/** Sparse LU factors with the row permutation and optional column permutation. */
export interface SLUDecomposition<
  Q extends number[] | null = number[] | null,
> extends LUDecomposition {
  L: CollectionMatrix;
  U: CollectionMatrix;
  q: Q;
}

/** Natural ordering has no column permutation. Other valid orders return one. */
export type CompatSlu = {
  (matrix: mathFunctions.BridgeMatrix, order: 0, threshold: number): SLUDecomposition<null>;
  (
    matrix: mathFunctions.BridgeMatrix,
    order: 1 | 2 | 3,
    threshold: number
  ): SLUDecomposition<number[]>;
  (matrix: mathFunctions.BridgeMatrix, order: number, threshold: number): SLUDecomposition;
} & typeof mathFunctions.slu;

/** Orthogonal and upper triangular factors. */
export interface QRDecomposition {
  Q: MathCollection;
  R: MathCollection;
}

/** Schur vectors and the quasi-triangular Schur form. */
export interface SchurDecomposition {
  U: MathCollection;
  T: MathCollection;
}

type Decompose<TResult> = (matrix: MathCollection) => TResult;

type Eigenvalues = ReturnType<typeof mathFunctions.eigs>['values'];
type Eigenvalue = Extract<Eigenvalues, unknown[]>[number];
type EigenContainer<Input> = Input extends readonly unknown[]
  ? Eigenvalue[]
  : Input extends mathFunctions.BridgeMatrix
    ? mathFunctions.BridgeMatrix
    : Eigenvalues;
type EigenPrecision = number | import('@danielsimonjr/mathts-core').BigNumber;
type EigenOptions = { precision?: EigenPrecision; eigenvectors?: boolean; matricize?: boolean };
type EigenStorage<Input, Options> = Options extends { matricize: true }
  ? mathFunctions.BridgeMatrix
  : Options extends { matricize: false }
    ? Eigenvalue[]
    : 'matricize' extends keyof Options
      ? Eigenvalues
      : EigenContainer<Input>;
type Eigenvectors<Values> = { eigenvectors: { value: Eigenvalue; vector: Values }[] };
type EigenResult<Values, Options> = { values: Values } & (Options extends {
  eigenvectors: false | undefined;
}
  ? unknown
  : Options extends { eigenvectors: true }
    ? Eigenvectors<Values>
    : 'eigenvectors' extends keyof Options
      ? Partial<Eigenvectors<Values>>
      : Eigenvectors<Values>);

/** Eigenvectors are present by default and absent when explicitly disabled. */
type EigsFn = {
  <Input, const Options extends EigenOptions | EigenPrecision = number>(
    matrix: Input,
    options?: Options
  ): EigenResult<EigenStorage<Input, Options>, Options>;
} & typeof mathFunctions.eigs;

// The shared scope creates intermediate wrappers. Assign public ownership only at exit.
function namedResult(fn: Fn): Fn {
  return new Proxy(fn, {
    apply(target, receiver, args: unknown[]) {
      return mapLinalgResult(Reflect.apply(target, receiver, args), (part) => {
        const kind = compatMatrixKind(part);
        if (kind === 'dense') return ownCompatMatrixResult(part, namedMatrixOwners.DenseMatrix);
        if (kind === 'sparse') return ownCompatMatrixResult(part, namedMatrixOwners.SparseMatrix);
        return part;
      });
    },
  });
}

export const cross = /* #__PURE__ */ namedResult(
  compatLinalg.cross
) as unknown as typeof mathFunctions.cross;
export const ctranspose = /* #__PURE__ */ namedResult(
  compatLinalg.ctranspose
) as unknown as typeof mathFunctions.ctranspose;
export const det = compatLinalg.det as unknown as typeof shims.det;
export const dot = compatLinalg.dot as unknown as typeof mathFunctions.dot;
export const eigs = /* #__PURE__ */ namedResult(compatLinalg.eigs) as unknown as EigsFn;
export const expm: Fn = /* #__PURE__ */ namedResult(compatLinalg.expm);
export const inv = /* #__PURE__ */ namedResult(
  compatLinalg.inv
) as unknown as typeof mathFunctions.inv;
export const kron = /* #__PURE__ */ namedResult(
  compatLinalg.kron
) as unknown as typeof mathFunctions.kron;
export const lsolve = /* #__PURE__ */ namedResult(
  compatLinalg.lsolve
) as unknown as typeof mathFunctions.lsolve;
export const lsolveAll = /* #__PURE__ */ namedResult(
  compatLinalg.lsolveAll
) as unknown as typeof mathFunctions.lsolveAll;
export const lup = /* #__PURE__ */ namedResult(
  compatLinalg.lup
) as unknown as Decompose<LUDecomposition> & typeof mathFunctions.lup;
export const lusolve = /* #__PURE__ */ namedResult(
  compatLinalg.lusolve
) as unknown as typeof mathFunctions.lusolve;
export const lyap: Fn = compatLinalg.lyap;
export const pinv = compatLinalg.pinv as unknown as typeof mathFunctions.pinv;
export const qr = /* #__PURE__ */ namedResult(
  compatLinalg.qr
) as unknown as Decompose<QRDecomposition> & typeof mathFunctions.qr;
export const rotate = /* #__PURE__ */ namedResult(
  compatLinalg.rotate
) as unknown as typeof mathFunctions.rotate;
export const rotationMatrix = /* #__PURE__ */ namedResult(
  compatLinalg.rotationMatrix
) as unknown as import('../types/collection-types.js').CompatRotationMatrix;
export const schur = /* #__PURE__ */ namedResult(
  compatLinalg.schur
) as Decompose<SchurDecomposition> & Fn;
export const slu = /* #__PURE__ */ namedResult(compatLinalg.slu) as unknown as CompatSlu;
export const sqrtm = /* #__PURE__ */ namedResult(
  compatLinalg.sqrtm
) as unknown as typeof mathFunctions.sqrtm;
export const sylvester: Fn = /* #__PURE__ */ namedResult(compatLinalg.sylvester);
export const trace = compatLinalg.trace as unknown as typeof mathFunctions.trace;
export const transpose = /* #__PURE__ */ namedResult(
  compatLinalg.transpose
) as unknown as typeof shims.transpose;
export const usolve = /* #__PURE__ */ namedResult(
  compatLinalg.usolve
) as unknown as typeof mathFunctions.usolve;
export const usolveAll = /* #__PURE__ */ namedResult(
  compatLinalg.usolveAll
) as unknown as typeof mathFunctions.usolveAll;
