# uniquetol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/unique.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/unique.ts)

**Surfaces:** functions export

**Usage**

```ts
uniquetol(a: SortableOrScalarInput, tolOrOptions?: number | UniquetolOptions, options?: UniquetolOptions): number[] | number[][] | UniquetolResult
```

**See Also:** [`unique`](unique.md) · [`uniqueAll`](uniqueAll.md) · [`uniqueCounts`](uniqueCounts.md) · [`uniqueInverse`](uniqueInverse.md) · [`uniqueValues`](uniqueValues.md)
<!-- END GENERATED -->

Unique elements within a tolerance (MATLAB [`uniquetol`](uniquetol.md)).

## Details

- `A`, `tol` — Array and comparison tolerance.

## Examples

### Basic Examples

```ts
uniquetol([1, 1.0000001, 2], 1e-9); // => [1, 1.0000001, 2]
```

## See Also

[[`unique`](unique.md)](unique.md) is exact.
