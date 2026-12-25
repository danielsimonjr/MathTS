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
// matrixSqrtm([[4, 0], [0, 9]]) gives [[2, 0], [0, 3]], in the class of the argument.
// A DenseMatrix argument gives a DenseMatrix, a coordinate Array argument a coordinate Array.
```

## See Also

[`matrixPower`](matrixPower.md) with 0.5.
