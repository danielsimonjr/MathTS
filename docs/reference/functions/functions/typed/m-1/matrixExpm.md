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

Matrix exponential by Padé-13 scaling-and-squaring (Higham 2005), in the class of the argument.

## Details

- `A` — `DenseMatrix`, boxed matrix, sparse matrix, or coordinate matrix.
- A native `DenseMatrix` argument gives a native `DenseMatrix`, a boxed matrix a boxed one, a sparse matrix a sparse one, a coordinate `Array` a coordinate `Array`.

## Examples

### Basic Examples

```ts
matrixExpm([
  [0, 0],
  [0, 0],
]); // gives a DenseMatrix of [[1, 0], [0, 1]]
matrixExpm([
  [1, 0],
  [0, 1],
]).toArray(); // => [[2.718281828459046, 0], [0, 2.718281828459046]]
```

## See Also

`matrixLogm` is the inverse map, `matrixSqrtm` the square root.
