# lookup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/table-lookup.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/table-lookup.ts)

**Surfaces:** functions export

**Usage**

```ts
lookup(z: LookupKey, a: ArrayOpsInput, b: ArrayOpsInput, options?: LookupOptions): unknown[]
```

**See Also:** [`hlookup`](../h-3/hlookup.md) · [`match`](../m-1/match.md) · [`vlookup`](../u-v/vlookup.md)
<!-- END GENERATED -->

Vector lookup in the Mathcad manner: positions of [`value`](../../../core/types/t-v/value.md) map into the results.

## Details

- [`value`](../../../core/types/t-v/value.md) — Value to find (comparisons exact unless `tol` is given).
- `lookupVector`, `resultVector` — Parallel 1-D vectors.

## Examples

### Basic Examples

```ts
lookup(2, [1, 2, 3], [10, 20, 30]); // => [20]
```

## See Also

[[`match`](../m-1/match.md)](../m-1/match.md) gives positions only.
