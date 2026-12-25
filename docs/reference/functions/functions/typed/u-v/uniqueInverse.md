# uniqueInverse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/unique.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/unique.ts)

**Surfaces:** functions export

**Usage**

```ts
uniqueInverse(a: SortableOrScalarInput): UniqueInverseResult
```

**See Also:** [`unique`](unique.md) · [`uniqueAll`](uniqueAll.md) · [`uniqueCounts`](uniqueCounts.md) · [`uniqueValues`](uniqueValues.md) · [`uniquetol`](uniquetol.md)
<!-- END GENERATED -->

Unique values with the inverse indices (`numpy.unique_inverse`).

## Details

- `x` — Array input; returns `{ values, inverseIndices }`.

## Examples

### Basic Examples

```ts
uniqueInverse([2, 1, 2]); // => { values: [1, 2], inverseIndices: [1, 0, 1] }
```

## See Also

[`uniqueAll`](uniqueAll.md).
