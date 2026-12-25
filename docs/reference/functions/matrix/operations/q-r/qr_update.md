# qr_update

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/lu-qr-updates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/lu-qr-updates.ts)

**Surfaces:** functions export

**Usage**

```ts
qr_update(Q: LinalgMatrixInput, R: LinalgMatrixInput, u: readonly number[] | Float64Array | readonly (readonly number[])[], v: readonly number[] | Float64Array | readonly (readonly number[])[]): QrUpdateResult
```

**See Also:** [`luFactor`](../j-l/luFactor.md) · [`lu_factor`](../j-l/lu_factor.md) · [`planerot`](../p-2/planerot.md) · [`qrDelete`](qrDelete.md) · [`qrInsert`](qrInsert.md) · [`qrUpdate`](qrUpdate.md) · [`qr_delete`](qr_delete.md) · [`qr_insert`](qr_insert.md)
<!-- END GENERATED -->

Snake-case spelling of `qrUpdate`.

## Details

- `qr_update(Q, R, u, v)` is identical to [`qrUpdate`](qrUpdate.md); see that page for details.

## Options

- The options of [`qrUpdate`](qrUpdate.md) apply unchanged.

## Examples

### Basic Examples

```ts
const { Q, R } = qr([
  [1, 2],
  [3, 4],
]);
typeof qr_update(Q, R, [1, 0], [0, 1]).Q; // => 'object'
```

## See Also

[`qrUpdate`](qrUpdate.md) is the camel-case spelling.
