# qrInsert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/lu-qr-updates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/lu-qr-updates.ts)

**Surfaces:** functions export

**Usage**

```ts
qrInsert(Q: LinalgMatrixInput, R: LinalgMatrixInput, u: readonly number[] | Float64Array | readonly (readonly number[])[], k: number, which?: QrWhich): QrUpdateResult
```

**See Also:** [`luFactor`](../j-l/luFactor.md) · [`lu_factor`](../j-l/lu_factor.md) · [`planerot`](../p-2/planerot.md) · [`qrDelete`](qrDelete.md) · [`qrUpdate`](qrUpdate.md) · [`qr_delete`](qr_delete.md) · [`qr_insert`](qr_insert.md) · [`qr_update`](qr_update.md)
<!-- END GENERATED -->

Insert rows or columns into a QR factorization by Givens rotations.

## Details

- `qrInsert(Q, R, u, k, which?)` inserts the row vector (or column vector) `u` at index `k` and returns the updated `{ Q, R }`; a 2-D `u` inserts a block of rows or columns.
- The rotations update `Q` and `R` in place rather than refactoring.

## Options

- `which` — `'row'` (default) or `'col'`.

## Examples

### Basic Examples

```ts
const { Q, R } = qr([
  [1, 2],
  [3, 4],
]);
const ins = qrInsert(Q, R, [5, 6], 1, 'row');
ins.R.length; // => 3
```

## See Also

[`qrDelete`](qrDelete.md) removes rows or columns, and [`qrUpdate`](qrUpdate.md) applies a rank-1 change.
