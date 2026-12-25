# vlookup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/table-lookup.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/table-lookup.ts)

**Surfaces:** functions export

**Usage**

```ts
vlookup(z: LookupKey, a: ArrayOpsInput, column: number, options?: LookupOptions): unknown[]
```

**See Also:** [`hlookup`](../h-3/hlookup.md) · [`lookup`](../l-4/lookup.md) · [`match`](../m-1/match.md)
<!-- END GENERATED -->

Search the first column of a matrix and return another column in the same rows (Mathcad [`vlookup`](vlookup.md)).

## Details

- [`value`](../../../core/types/t-v/value.md) — Value to find.
- `table` — 2-D matrix.
- `col` — 0-based column whose entries return.

## Examples

### Basic Examples

```ts
vlookup(
  1,
  [
    [1, 10],
    [5, 8],
    [3, 6],
  ],
  1
); // => [10]
```

## See Also

[[`hlookup`](../h-3/hlookup.md)](../h-3/hlookup.md) searches the first row.
