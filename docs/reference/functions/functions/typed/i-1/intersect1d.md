# intersect1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sets.ts)

**Surfaces:** functions export

**Usage**

```ts
intersect1d(ar1: SortableOrScalarInput, ar2: SortableOrScalarInput, options?: Intersect1dOptions): unknown[] | Intersect1dResult
```

**See Also:** [`intersectSet`](intersectSet.md) · [`isin`](../i-2/isin.md) · [`ismember`](../i-2/ismember.md) · [`ismembertol`](../i-2/ismembertol.md) · [`setdiff`](../s-1/setdiff.md) · [`setxor`](../s-1/setxor.md) · [`union`](../u-v/union.md) · [`union1d`](../u-v/union1d.md)
<!-- END GENERATED -->

Sorted common elements of two arrays (`numpy.intersect1d`).

## Details

- `a`, `b` — Input arrays.

## Examples

### Basic Examples

```ts
intersect1d([1, 2, 3], [2, 3, 4]); // => [2, 3]
```

## See Also

[[`union1d`](../u-v/union1d.md)](../u-v/union1d.md) and [[`setdiff`](../s-1/setdiff.md)](../s-1/setdiff.md).
