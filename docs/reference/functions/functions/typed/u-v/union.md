# union

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sets.ts)

**Surfaces:** functions export

**Usage**

```ts
union(a: SortableOrScalarInput, b: SortableOrScalarInput, flagOrOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions, extraOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions): unknown[] | MatlabSetBinaryResult
```

**See Also:** [`intersect1d`](../i-1/intersect1d.md) · [`intersectSet`](../i-1/intersectSet.md) · [`isin`](../i-2/isin.md) · [`ismember`](../i-2/ismember.md) · [`ismembertol`](../i-2/ismembertol.md) · [`setdiff`](../s-1/setdiff.md) · [`setxor`](../s-1/setxor.md) · [`union1d`](union1d.md)
<!-- END GENERATED -->

Sorted union of two arrays.

## Details

- `a`, `b` — Input arrays.

## Examples

### Basic Examples

```ts
union([1, 2], [2, 3]); // => [1, 2, 3]
```

## See Also

[[`union1d`](union1d.md)](union1d.md).
