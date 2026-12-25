# qrDelete

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/lu-qr-updates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/lu-qr-updates.ts)

**Surfaces:** functions export

**Usage**

```ts
qrDelete(Q: LinalgMatrixInput, R: LinalgMatrixInput, k: number, p?: number, which?: QrWhich): QrUpdateResult
```

**See Also:** [`luFactor`](../j-l/luFactor.md) · [`lu_factor`](../j-l/lu_factor.md) · [`planerot`](../p-2/planerot.md) · [`qrInsert`](qrInsert.md) · [`qrUpdate`](qrUpdate.md) · [`qr_delete`](qr_delete.md) · [`qr_insert`](qr_insert.md) · [`qr_update`](qr_update.md)
<!-- END GENERATED -->

Remove rows or columns from a QR factorization by Givens downdating.

## Details

- `qrDelete(Q, R, k, p?, which?)` removes `p` rows (default, `which: 'row'`) or columns starting at index `k` and returns the updated `{ Q, R }`; economy factors stay economy.
- The rotations keep `Q` orthogonal and `R` upper triangular without recomputing from the original data.

## Options

- `p` — number of rows (or columns) to delete (default `1`).
- `which` — `'row'` (default) or `'col'`.

## Examples

### Basic Examples

```ts
const { Q, R } = qr([
  [1, 2],
  [3, 4],
]);
const d = qrDelete(Q, R, 0);
typeof d.R; // => 'object'
```

## See Also

[`qrInsert`](qrInsert.md) adds rows or columns, and [`qrUpdate`](qrUpdate.md) applies a rank-1 change.
