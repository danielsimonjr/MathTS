# uniqueValues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/unique.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/unique.ts)

**Surfaces:** functions export

**Usage**

```ts
uniqueValues(a: SortableOrScalarInput): unknown[]
```

**See Also:** [`unique`](unique.md) · [`uniqueAll`](uniqueAll.md) · [`uniqueCounts`](uniqueCounts.md) · [`uniqueInverse`](uniqueInverse.md) · [`uniquetol`](uniquetol.md)
<!-- END GENERATED -->

Sorted unique values of an array (`numpy.unique_values`).

## Details

- `x` — Array input.

## Examples

### Basic Examples

```ts
uniqueValues([2, 1, 2]); // => [1, 2]
```

## See Also

[[`unique`](unique.md)](unique.md).
