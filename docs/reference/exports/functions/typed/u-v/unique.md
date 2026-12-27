# unique

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/unique.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/unique.ts)

**Surfaces:** functions export

**Usage**

```ts
unique(a: SortableOrScalarInput, optionsOrFlag?: UniqueSetOrder | UniqueOccurrence | 'rows' | UniqueOptions, extraOptions?: UniqueSetOrder | UniqueOccurrence | 'rows' | UniqueOptions): unknown[] | UniqueResult
```

**See Also:** [`uniqueAll`](uniqueAll.md) · [`uniqueCounts`](uniqueCounts.md) · [`uniqueInverse`](uniqueInverse.md) · [`uniqueValues`](uniqueValues.md) · [`uniquetol`](uniquetol.md)
<!-- END GENERATED -->

Sorted unique elements of an array.

## Details

- `a` — Array input.

## Examples

### Basic Examples

```ts
unique([2, 1, 2]); // => [1, 2]
```

## See Also

[`uniqueValues`](uniqueValues.md) returns the same list, [`uniqueCounts`](uniqueCounts.md) adds counts.
