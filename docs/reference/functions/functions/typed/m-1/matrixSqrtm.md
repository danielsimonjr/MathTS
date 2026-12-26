# matrixSqrtm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/matrix-functions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixSqrtm(...args: unknown[]): DenseMatrix | SparseMatrix | number[][] | BridgeDenseMatrix | BridgeSparseMatrix
```

**See Also:** [`matrixExpm`](matrixExpm.md) · [`matrixLogm`](matrixLogm.md)
<!-- END GENERATED -->

Principal matrix square root by Newton iteration (with eigendecomposition fallback).

## Details

- `A` — `DenseMatrix` or coordinate matrix.
- Throws for negative or complex eigenvalues.

## Examples

### Basic Examples

```ts
matrixSqrtm([
  [4, 0],
  [0, 9],
]); // => [[2, 0], [0, 3]]
```

### Properties and Relations

Squaring the result by matrix multiplication recovers the off-diagonal entry.

```ts
matrixSqrtm([
  [4, 4],
  [0, 4],
]); // => [[2, 1], [0, 2]]
```

## See Also

[`matrixPower`](matrixPower.md) with 0.5.
