# cho_solve_banded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
cho_solve_banded(factor: ChoBandedFactorInput, b: readonly number[] | Float64Array, options?: ChoSolveOptions): number[]
cho_solve_banded(factor: ChoBandedFactorInput, b: readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[][]
cho_solve_banded(factor: ChoBandedFactorInput, b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[] | number[][]
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolve`](choSolve.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_factor`](cho_factor.md) · [`cho_solve`](cho_solve.md) · [`cholFlag`](cholFlag.md) · [`choleskyBanded`](choleskyBanded.md) · [`cholesky_banded`](cholesky_banded.md)
<!-- END GENERATED -->
