# orthogonalProcrustes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/orthogonal-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/orthogonal-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
orthogonalProcrustes(A: ComplexOrRealMatrixInput, B: ComplexOrRealMatrixInput): OrthogonalProcrustesResult
```

**See Also:** [`cossin`](../c-2/cossin.md) · [`diagsvd`](../d/diagsvd.md) · [`matrixBalance`](../m-n/matrixBalance.md) · [`qrMultiply`](../q-r/qrMultiply.md)
<!-- END GENERATED -->

Solve the orthogonal Procrustes problem `min ‖A·R - B‖` over orthogonal `R`.

## Details

- `orthogonalProcrustes(A, B)` returns `{ R, scale }` for two equal-shape matrices: `R` is the orthogonal (unitary for complex inputs) factor from the SVD of `Aᵀ·B`, minimizing `‖A·R − B‖_F`, and `scale` is `trace(Aᵀ·B·R)` — the best scalar multiple of the alignment.
- Shape mismatch throws; complex inputs promote `R` to `Complex` entries.

## Options

- None.

## Examples

### Basic Examples

```ts
orthogonalProcrustes(
  [
    [1, 0],
    [0, 1],
  ],
  [
    [0, 1],
    [1, 0],
  ]
).R; // => [[0, 1], [1, 0]]
```

## See Also

[`cossin`](../c-2/cossin.md) factors the same orthogonal family, and [`svd`](../s-2/svd.md) powers the construction.
