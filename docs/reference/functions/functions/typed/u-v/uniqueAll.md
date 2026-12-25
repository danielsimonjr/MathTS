# uniqueAll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/unique.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/unique.ts)

**Surfaces:** functions export

**Usage**

```ts
uniqueAll(a: SortableOrScalarInput): UniqueAllResult
```

**See Also:** [`unique`](unique.md) · [`uniqueCounts`](uniqueCounts.md) · [`uniqueInverse`](uniqueInverse.md) · [`uniqueValues`](uniqueValues.md) · [`uniquetol`](uniquetol.md)
<!-- END GENERATED -->

Unique values with indices, inverse indices, and counts (`numpy.unique_all`).

## Details

- `x` — Array input; returns `{ values, indices, inverseIndices, counts }`.

## Examples

### Basic Examples

```ts
uniqueAll([2, 1, 2]); // => { values: [1, 2], indices: [1, 0], inverseIndices: [1, 0, 1], counts: [1, 2] }
```

## See Also

[`uniqueCounts`](uniqueCounts.md) and [`uniqueInverse`](uniqueInverse.md).
