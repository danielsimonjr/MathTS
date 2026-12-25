# qr_insert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/lu-qr-updates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/lu-qr-updates.ts)

**Surfaces:** functions export

**Usage**

```ts
qr_insert(Q: LinalgMatrixInput, R: LinalgMatrixInput, u: readonly number[] | Float64Array | readonly (readonly number[])[], k: number, which?: QrWhich): QrUpdateResult
```

**See Also:** [`luFactor`](../j-l/luFactor.md) · [`lu_factor`](../j-l/lu_factor.md) · [`planerot`](../p-2/planerot.md) · [`qrDelete`](qrDelete.md) · [`qrInsert`](qrInsert.md) · [`qrUpdate`](qrUpdate.md) · [`qr_delete`](qr_delete.md) · [`qr_update`](qr_update.md)
<!-- END GENERATED -->

Snake-case spelling of `qrInsert`.

## Details

- `qr_insert(Q, R, u, k, which?)` is identical to [`qrInsert`](qrInsert.md); see that page for details.

## Options

- The options of [`qrInsert`](qrInsert.md) apply unchanged.

## Examples

### Basic Examples

```ts
const { Q, R } = qr([
  [1, 2],
  [3, 4],
]);
qr_insert(Q, R, [5, 6], 1).R.length; // => 3
```

## See Also

[`qrInsert`](qrInsert.md) is the camel-case spelling.
