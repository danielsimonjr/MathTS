# match

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/table-lookup.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/table-lookup.ts)

**Surfaces:** functions export

**Usage**

```ts
match(z: LookupKey, a: ArrayOpsInput, options?: LookupOptions): number[] | [row: number, column: number][]
```

**See Also:** [`hlookup`](../h-3/hlookup.md) · [`lookup`](../l-4/lookup.md) · [`vlookup`](../u-v/vlookup.md)
<!-- END GENERATED -->

Positions of a value in a vector or matrix (Mathcad [`match`](match.md)).

## Details

- [`value`](../../../core/types/t-v/value.md) — Value to find.
- `data` — Vector or matrix searched in full.

## Examples

### Basic Examples

```ts
match(5, [1, 5, 3]); // => [1]
```

## See Also

[[`lookup`](../l-4/lookup.md)](../l-4/lookup.md) returns the mapped values.
