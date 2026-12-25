# reshape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
reshape(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
reshape(...args: unknown[]): unknown
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](matrixFromColumns.md) · [`matrixFromFunction`](matrixFromFunction.md) · [`matrixFromRows`](matrixFromRows.md)
<!-- END GENERATED -->

Reinterpret the entries of a collection in a new shape.

## Details

- `reshape(x, sizes)` returns a new container with the requested shape and the entries of `x` in row-major order; the entry count must match, and a mismatch throws a `DimensionError`.
- An array input gives an array, a matrix input a matrix of the storage of the input.
- Deep inputs flatten first, so `reshape([[1, 2], [3, 4]], [4])` reshapes the flat sequence.

## Examples

### Basic Examples

```ts
reshape([1, 2, 3, 4, 5, 6], [2, 3]); // => [[1,2,3],[4,5,6]]
reshape(
  [
    [1, 2],
    [3, 4],
  ],
  [4]
); // => [1,2,3,4]
```

## See Also

[`resize`](resize.md) pads instead of throwing, and [`flatten`](../d-h/flatten.md) is the `[n]`-shaped special case.
