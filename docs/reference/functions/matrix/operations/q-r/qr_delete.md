# qr_delete

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/lu-qr-updates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/lu-qr-updates.ts)

**Surfaces:** functions export

**Usage**

```ts
qr_delete(Q: LinalgMatrixInput, R: LinalgMatrixInput, k: number, p?: number, which?: QrWhich): QrUpdateResult
```

**See Also:** [`luFactor`](../j-l/luFactor.md) · [`lu_factor`](../j-l/lu_factor.md) · [`planerot`](../p-2/planerot.md) · [`qrDelete`](qrDelete.md) · [`qrInsert`](qrInsert.md) · [`qrUpdate`](qrUpdate.md) · [`qr_insert`](qr_insert.md) · [`qr_update`](qr_update.md)
<!-- END GENERATED -->

Snake-case spelling of `qrDelete`.

## Details

- `qr_delete(Q, R, k, p?, which?)` is identical to [`qrDelete`](qrDelete.md); see that page for details.

## Options

- The options of [`qrDelete`](qrDelete.md) apply unchanged.

## Examples

### Basic Examples

```ts
const { Q, R } = qr([
  [1, 2],
  [3, 4],
]);
qr_delete(Q, R, 0).R.length; // => 1
```

## See Also

[`qrDelete`](qrDelete.md) is the camel-case spelling.
