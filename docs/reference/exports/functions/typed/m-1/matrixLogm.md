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

Compute the matrix logarithm of a square matrix.

## Details

- The result preserves the input storage format. For a diagonal matrix with positive entries, the matrix logarithm takes the natural logarithm of each diagonal entry and leaves off-diagonal zeros in place.

## Examples

### Basic Examples

```ts
matrixLogm([
  [Math.E, 0],
  [0, 1],
]); // => [[1, 0], [0, 0]]
```

### Properties and Relations

Exponentiate the logarithm to recover a shear matrix.

```ts
matrixExpm(
  matrixLogm([
    [1, 2],
    [0, 1],
  ])
); // => [[1, 2], [0, 1]]
```

## See Also

[`matrixLog`](matrixLog.md) is the array-form logarithm.
