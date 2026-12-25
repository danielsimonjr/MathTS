# uniqueCounts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/unique.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/unique.ts)

**Surfaces:** functions export

**Usage**

```ts
uniqueCounts(a: SortableOrScalarInput): UniqueCountsResult
```

**See Also:** [`unique`](unique.md) · [`uniqueAll`](uniqueAll.md) · [`uniqueInverse`](uniqueInverse.md) · [`uniqueValues`](uniqueValues.md) · [`uniquetol`](uniquetol.md)
<!-- END GENERATED -->

Unique values with their counts (`numpy.unique_counts`).

## Details

- `x` — Array input; returns `{ values, counts }`.

## Examples

### Basic Examples

```ts
uniqueCounts([2, 1, 2]); // => { values: [1, 2], counts: [1, 2] }
```

## See Also

[[`numunique`](../n-2/numunique.md)](../n-2/numunique.md) counts distinct values.
