# choSolveBanded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
choSolveBanded(factor: ChoBandedFactorInput, b: readonly number[] | Float64Array, options?: ChoSolveOptions): number[]
choSolveBanded(factor: ChoBandedFactorInput, b: readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[][]
choSolveBanded(factor: ChoBandedFactorInput, b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[] | number[][]
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolve`](choSolve.md) · [`cho_factor`](cho_factor.md) · [`cho_solve`](cho_solve.md) · [`cho_solve_banded`](cho_solve_banded.md) · [`cholFlag`](cholFlag.md) · [`choleskyBanded`](choleskyBanded.md) · [`cholesky_banded`](cholesky_banded.md)
<!-- END GENERATED -->

Solve a banded Hermitian positive-definite system from a banded Cholesky factor.

## Details

- `choSolveBanded(factor, b, options?)` solves with the banded factor returned by `choleskyBanded`: `factor` is `{ cb, lower }` (or `[cb, lower]`), and the half-bandwidth is `cb.length - 1`.
- Substitution runs along each band instead of across all columns, so the cost is O(n·u) for half-bandwidth `u` rather than O(n²).
- `b` may be a vector or a matrix with one right-hand side per column; the return shape matches `b`. A zero diagonal throw rejects a singular factor.

## Options

- `options.checkFinite` — reject non-finite values when `true` (default `true`).

## Examples

### Basic Examples

```ts
const f = choleskyBanded([
  [0, 1],
  [4, 3],
]);
choSolveBanded([f, false], [1, 2]); // => [0.09090909090909091, 0.6363636363636364]
```

## See Also

[`choSolve`](choSolve.md) solves dense factors, and [`choleskyBanded`](choleskyBanded.md) builds the banded factor.
