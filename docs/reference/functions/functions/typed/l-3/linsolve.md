# linsolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/root-finding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/root-finding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
linsolve(A: number[][] | DenseMatrix | SparseMatrix, b: number[] | NumberTypedArray | number[][] | DenseMatrix | SparseMatrix): number[]
linsolve(A: number[][] | DenseMatrix | SparseMatrix, b: number[] | NumberTypedArray, opts: LinsolveOptions): number[]
linsolve(A: number[][] | DenseMatrix | SparseMatrix, b: number[][] | DenseMatrix | SparseMatrix, opts: LinsolveOptions): number[] | number[][]
linsolve(A: MatrixArgument | unknown[][], b: unknown[] | NumberTypedArray | unknown[][] | DenseMatrix | SparseMatrix | FactoryMatrix, opts?: LinsolveOptions): unknown[]
linsolve(A: MatrixArgument | NumericOrUnitMatrix, b: readonly NumericOrUnit[]): NumericOrUnit[]
linsolve(A: MatrixArgument | NumericOrUnitMatrix, b: readonly NumericOrUnit[] | NumericOrUnitMatrix, opts: LinsolveOptions): NumericOrUnit[] | NumericOrUnit[][]
linsolve(A: MatrixArgument | unknown[][] | NumericOrUnitMatrix, b: | unknown[] | NumberTypedArray | unknown[][] | DenseMatrix | SparseMatrix | FactoryMatrix | readonly NumericOrUnit[] | NumericOrUnitMatrix, opts?: LinsolveOptions): unknown[]
```

**See Also:** [`findRoot`](../f-1/findRoot.md)
<!-- END GENERATED -->

Solve a linear system or a triangular marked one, dispatching to typed `lusolve`.

## Details

- `A`, `b` — System matrix and right-hand side.
- `options` — `{ LT, UT }` mark a lower/upper triangular system for the fast path; typed entries keep their type.

## Examples

### Basic Examples

```ts
linsolve(
  [
    [2, 1],
    [1, 3],
  ],
  [5, 10]
); // => [1, 3]
```

## See Also

[`leftDivide`](../l-2/leftDivide.md) is the MATLAB operator surface.
