# lu_factor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/lu-qr-updates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/lu-qr-updates.ts)

**Surfaces:** functions export

**Usage**

```ts
lu_factor(A: LinalgMatrixInput, options?: LuFactorOptions): LuFactorResult
```

**See Also:** [`luFactor`](luFactor.md) · [`planerot`](../p-2/planerot.md) · [`qrDelete`](../q-r/qrDelete.md) · [`qrInsert`](../q-r/qrInsert.md) · [`qrUpdate`](../q-r/qrUpdate.md) · [`qr_delete`](../q-r/qr_delete.md) · [`qr_insert`](../q-r/qr_insert.md) · [`qr_update`](../q-r/qr_update.md)
<!-- END GENERATED -->

Snake-case spelling of `luFactor`.

## Details

- `lu_factor(A, options?)` is identical to [`luFactor`](luFactor.md); see that page for details.

## Options

- The options of [`luFactor`](luFactor.md) apply unchanged.

## Examples

### Basic Examples

```ts
Object.keys(
  lu_factor([
    [2, 1],
    [4, 3],
  ])
); // => ['lu', 'piv']
```

## See Also

[`luFactor`](luFactor.md) is the camel-case spelling.
