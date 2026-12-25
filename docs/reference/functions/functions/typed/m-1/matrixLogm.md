# matrixLogm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/matrix-functions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixLogm(...args: unknown[]): DenseMatrix | SparseMatrix | number[][] | BridgeDenseMatrix | BridgeSparseMatrix
```

**See Also:** [`matrixExpm`](matrixExpm.md) · [`matrixSqrtm`](matrixSqrtm.md)
<!-- END GENERATED -->

Matrix logarithm in the class of the argument.

## Details

- `A` — Square matrix of any matrix kind.

## Examples

### Basic Examples

```ts
// matrixLogm([[e, 0], [0, e]]) gives [[1, 0], [0, 1]], in the class of the argument.
// A DenseMatrix argument gives a DenseMatrix, a boxed matrix a boxed matrix, a sparse matrix a sparse matrix.
```

## See Also

[`matrixLog`](matrixLog.md) is the array-form logarithm.
