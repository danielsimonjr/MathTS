# subset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
subset(Matrix, Index)
subset(Array, Index)
subset(Object, Index)
subset(string, Index)
subset(Matrix, Index, any, any)
subset(Array, Index, any, any)
subset(Array, Index, any)
subset(Matrix, Index, any)
subset(string, Index, string)
subset(string, Index, string, string)
subset(Object, Index, any)
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md)
<!-- END GENERATED -->

Read or assign a subset of an array or matrix through an index.

## Details

- `subset(x, index)` reads the selection the [`indexFn`](../i-l/indexFn.md) object names; `subset(x, index, value)` assigns it and returns the whole container with the selection replaced.
- An index that names a **new** dimension outside the current shape extends the container; a replacement that does not fit the selection throws a `DimensionError`.
- The storage of the input carries over, and out-of-bounds selection addresses throw.

## Examples

### Basic Examples

```ts
subset(
  [
    [1, 2],
    [3, 4],
  ],
  indexFn([0, 1], [0])
); // => [[1],[3]]
```

## See Also

[`indexFn`](../i-l/indexFn.md) builds the index this function reads, and [`resize`](../m-r/resize.md) changes the whole shape instead of one region.
