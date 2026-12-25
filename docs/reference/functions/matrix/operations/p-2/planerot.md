# planerot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/lu-qr-updates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/lu-qr-updates.ts)

**Surfaces:** functions export

**Usage**

```ts
planerot(x: readonly number[] | Float64Array): PlanerotResult
```

**See Also:** [`luFactor`](../j-l/luFactor.md) · [`lu_factor`](../j-l/lu_factor.md) · [`qrDelete`](../q-r/qrDelete.md) · [`qrInsert`](../q-r/qrInsert.md) · [`qrUpdate`](../q-r/qrUpdate.md) · [`qr_delete`](../q-r/qr_delete.md) · [`qr_insert`](../q-r/qr_insert.md) · [`qr_update`](../q-r/qr_update.md)
<!-- END GENERATED -->

Build the Givens plane rotation zeroing the second entry of a 2-vector.

## Details

- `planerot(x)` returns `{ G, y }` for a 2-element input: `G` is the `2 × 2` Givens rotation with `G·x = y = [r, 0]` (`r = hypot(x0, x1)`), and it is the identity when `x1 = 0`.

## Options

- None.

## Examples

### Basic Examples

```ts
planerot([3, 4]).y; // => [5, 0]
```

### Scope

```ts
planerot([3, 4]).G; // => [[0.6, 0.8], [-0.8, 0.6]]
```

## See Also

[`qrUpdate`](../q-r/qrUpdate.md) and [`qrDelete`](../q-r/qrDelete.md) apply the same rotations block-wise, and [`cossin`](../c-2/cossin.md) factors orthogonal matrices.
