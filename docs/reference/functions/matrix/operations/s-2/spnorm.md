# spnorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-direct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-direct.ts)

**Surfaces:** functions export

**Usage**

```ts
spnorm(A: SparseMatrixInput, ord?: SparseNormOrd): number
```

**See Also:** [`factorized`](../f-h/factorized.md) · [`sparseExpm`](../s-1/sparseExpm.md) · [`sparseInv`](sparseInv.md) · [`sparseMatrixPower`](sparseMatrixPower.md) · [`spilu`](spilu.md) · [`splu`](splu.md) · [`spsolve`](spsolve.md) · [`spsolveTriangular`](spsolveTriangular.md)
<!-- END GENERATED -->

Sparse matrix norm in the supported orders.

## Details

- `spnorm(A, ord?)` computes the Frobenius norm (default) or the induced `1`, `-1`, `Infinity`, `-Infinity` norm straight from the stored structure; unsupported orders throw and `NaN` entries propagate.

## Options

- `ord` — `'fro'` (default), `1`, `-1`, `Infinity`/`'inf'`, or `-Infinity`/`'-inf'`.

## Examples

### Basic Examples

```ts
spnorm([
  [3, 0],
  [0, 4],
]); // => 5
```

### Scope

```ts
spnorm(
  [
    [3, 0],
    [0, 4],
  ],
  1
); // => 4
```

## See Also

[`matrixNorm`](../m/matrixNorm.md) is the dense entry, and [`onenormest`](../n-o/onenormest.md) estimates without exact counts.
