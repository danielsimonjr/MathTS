# qrMultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/orthogonal-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/orthogonal-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
qrMultiply(A: LinalgMatrixInput, c: readonly number[], options?: QrMultiplyOptions): QrMultiplyResult<number[]>
qrMultiply(A: LinalgMatrixInput, c: LinalgMatrixInput, options?: QrMultiplyOptions): QrMultiplyResult<number[][]>
```

**See Also:** [`cossin`](../c-2/cossin.md) · [`diagsvd`](../d/diagsvd.md) · [`matrixBalance`](../m/matrixBalance.md) · [`orthogonalProcrustes`](../n-o/orthogonalProcrustes.md)
<!-- END GENERATED -->

Apply a QR factor to new right-hand sides.

## Details

- `qrMultiply(A, c, options?)` computes `Qᵀ·c` (mode `'left'`, default) or `C·Q` (mode `'right'`) and returns `{ CQ, R }`; a vector `c` gives a vector, a matrix a matrix, and `pivoting: true` adds the column permutation `P` from the pivoted factorization.

## Options

- `options.mode` — `'left'` applies `Qᵀ` (default), `'right'` multiplies by `Q` from the right.
- `options.pivoting` — use the column-pivoted factorization and add `P` to the result.

## Examples

### Basic Examples

```ts
qrMultiply(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 1]
).CQ; // => [1.2649110640673518, 0.6324555320336759]
```

## See Also

[`qr`](../../../functions/factories/m-r/qr.md) builds the factors and [`qrUpdate`](qrUpdate.md) changes a rank-1 piece of them.
