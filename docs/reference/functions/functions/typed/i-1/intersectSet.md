# intersectSet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sets.ts)

**Surfaces:** functions export

**Usage**

```ts
intersectSet(a: SortableOrScalarInput, b: SortableOrScalarInput, flagOrOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions, extraOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions): unknown[] | MatlabSetBinaryResult
```

**See Also:** [`intersect1d`](intersect1d.md) · [`isin`](../i-2/isin.md) · [`ismember`](../i-2/ismember.md) · [`ismembertol`](../i-2/ismembertol.md) · [`setdiff`](../s-1/setdiff.md) · [`setxor`](../s-1/setxor.md) · [`union`](../u-v/union.md) · [`union1d`](../u-v/union1d.md)
<!-- END GENERATED -->

Set intersection of two arrays.

## Details

- `a`, `b` — Input arrays.

## Examples

### Basic Examples

```ts
intersectSet([1, 2, 3], [2, 3, 4]); // => [2, 3]
```

## See Also

[[`intersect1d`](intersect1d.md)](intersect1d.md).
