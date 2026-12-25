# luFactor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/lu-qr-updates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/lu-qr-updates.ts)

**Surfaces:** functions export

**Usage**

```ts
luFactor(A: LinalgMatrixInput, options?: LuFactorOptions): LuFactorResult
```

**See Also:** [`lu_factor`](lu_factor.md) · [`planerot`](../p-2/planerot.md) · [`qrDelete`](../q-r/qrDelete.md) · [`qrInsert`](../q-r/qrInsert.md) · [`qrUpdate`](../q-r/qrUpdate.md) · [`qr_delete`](../q-r/qr_delete.md) · [`qr_insert`](../q-r/qr_insert.md) · [`qr_update`](../q-r/qr_update.md)
<!-- END GENERATED -->

Compute the packed LU factorization with partial pivoting.

## Details

- `luFactor(A, options?)` returns `{ lu, piv }`: `lu` holds the packed factors (strictly lower triangle the multipliers `L`, upper triangle plus diagonal `U`), and `piv[k]` records the pivot row chosen at step `k` for a later triangular solve.
- `options.checkFinite` (default `true`) rejects non-finite entries.
- `lu_factor` is the snake-case spelling.

## Options

- `options.checkFinite` — reject non-finite entries when `true` (default `true`).

## Examples

### Basic Examples

```ts
const r = luFactor([
  [4, 2],
  [2, 3],
]);
r.lu; // => [[4, 2], [0.5, 2]]
```

## See Also

[`lu_factor`](lu_factor.md) is the snake-case spelling, and [`lu`](../../../functions/cas/j-l/lu.md) in the bridge category returns unpacked factors.
