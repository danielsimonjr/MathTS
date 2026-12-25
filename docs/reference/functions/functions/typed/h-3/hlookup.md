# hlookup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/table-lookup.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/table-lookup.ts)

**Surfaces:** functions export

**Usage**

```ts
hlookup(z: LookupKey, a: ArrayOpsInput, row: number, options?: LookupOptions): unknown[]
```

**See Also:** [`lookup`](../l-4/lookup.md) · [`match`](../m-1/match.md) · [`vlookup`](../u-v/vlookup.md)
<!-- END GENERATED -->

Search the first row of a matrix and return another row in the same columns (Mathcad [`hlookup`](hlookup.md)).

## Details

- [`value`](../../../core/types/t-v/value.md) — Value to find; comparison is exact unless `tol` is given.
- `table` — 2-D matrix.
- `row` — 0-based row whose entries return.
- Returns the array of all matches; a missing value reports an error.

## Examples

### Basic Examples

```ts
hlookup(
  1,
  [
    [1, 10],
    [5, 8],
    [3, 6],
  ],
  2
); // => [3]
```

## See Also

[[`vlookup`](../u-v/vlookup.md)](../u-v/vlookup.md) searches the first column.
