# lstsq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/lstsq.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/lstsq.ts)

**Surfaces:** functions export

**Usage**

```ts
lstsq(A: DecompositionMatrixInput, b: readonly number[] | Float64Array, options: LstsqOptions & { fullOutput: true; }): LstsqResult<number[]>
lstsq(A: DecompositionMatrixInput, b: readonly (readonly number[])[], options: LstsqOptions & { fullOutput: true; }): LstsqResult<number[][]>
lstsq(A: DecompositionMatrixInput, b: DenseMatrix | SparseMatrix, options: LstsqOptions & { fullOutput: true; }): LstsqResult<number[] | number[][]>
lstsq(A: DecompositionMatrixInput, b: readonly number[] | Float64Array, options?: LstsqOptions & { fullOutput?: false; }): number[]
lstsq(A: DecompositionMatrixInput, b: readonly (readonly number[])[], options?: LstsqOptions & { fullOutput?: false; }): number[][]
lstsq(A: DecompositionMatrixInput, b: DenseMatrix | SparseMatrix, options?: LstsqOptions & { fullOutput?: false; }): number[] | number[][]
lstsq(A: DecompositionMatrixInput, b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix | SparseMatrix, options?: LstsqOptions): number[] | number[][] | LstsqResult<number[] | number[][]>
lstsq(A: DecompositionMatrixInput | NumericOrUnitMatrix, b: readonly NumericOrUnit[], options?: LstsqOptions & { fullOutput?: false; }): NumericOrUnit[]
```

<!-- END GENERATED -->
