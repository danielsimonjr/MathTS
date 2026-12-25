# matrixExpm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/matrix-functions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixExpm(...args: unknown[]): DenseMatrix | SparseMatrix | number[][] | BridgeDenseMatrix | BridgeSparseMatrix
```

**Aliases:** `expm`

**See Also:** [`matrixLogm`](matrixLogm.md) · [`matrixSqrtm`](matrixSqrtm.md)
<!-- END GENERATED -->

The matrix exponential `expm(A)` of a square matrix.

## Details

- `matrixExpm(A)` runs the Padé-13 scaling-and-squaring algorithm (Higham 2005): the 1-norm of `A` is scaled into the Padé window with powers of 2, the Padé approximant of order 13 evaluates the scaled exponential, and `s` squarings undo the scaling.
- The result is a `DenseMatrix` for every accepted input: a `DenseMatrix`, a `SparseMatrix`, a nested array, or an object with a `toArray` method.
- A non-square input throws; an infinite 1-norm (a non-finite entry) reports that no acceptable parameters were found.
- `expm(0) = I` and `expm(t · I) = e^t · I` hold to near machine precision.

## Examples

### Basic Examples

```ts
matrixExpm([
  [2, 0],
  [0, 0],
]); // => [[7.38905609893065, 0], [0, 1]]
matrixExpm([
  [0, 1],
  [1, 0],
]); // => [[1.543080634815244, 1.1752011936438016], [1.1752011936438016, 1.543080634815244]]
```

## See Also

[`matrixLogm`](matrixLogm.md) is the inverse map, [`matrixSqrtm`](matrixSqrtm.md) the principal square root, and [`expmFrechet`](../../../matrix/operations/e/expmFrechet.md) the Fréchet derivative of this same map.
