# qrUpdate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/lu-qr-updates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/lu-qr-updates.ts)

**Surfaces:** functions export

**Usage**

```ts
qrUpdate(Q: LinalgMatrixInput, R: LinalgMatrixInput, u: readonly number[] | Float64Array | readonly (readonly number[])[], v: readonly number[] | Float64Array | readonly (readonly number[])[]): QrUpdateResult
```

**See Also:** [`luFactor`](../j-l/luFactor.md) · [`lu_factor`](../j-l/lu_factor.md) · [`planerot`](../p-2/planerot.md) · [`qrDelete`](qrDelete.md) · [`qrInsert`](qrInsert.md) · [`qr_delete`](qr_delete.md) · [`qr_insert`](qr_insert.md) · [`qr_update`](qr_update.md)
<!-- END GENERATED -->

Apply a rank-1 (or column block) update to a QR factorization.

## Details

- `qrUpdate(Q, R, u, v)` refactors `Q·R + u·vᵀ` (vectors) or `+ u·vᵀ` blockwise (2-D `u`, `v` with equal column counts) by Givens rotations, returning the new `{ Q, R }`.
- `u` must have one entry per row of `Q` and `v` one per column of `R`.

## Options

- None.

## Examples

### Basic Examples

```ts
const { Q, R } = qr([
  [1, 2],
  [3, 4],
]);
const up = qrUpdate(Q, R, [1, 0], [0, 1]);
typeof up.Q; // => 'object'
```

## See Also

[`qrInsert`](qrInsert.md) and [`qrDelete`](qrDelete.md) change the shape instead of the values.
