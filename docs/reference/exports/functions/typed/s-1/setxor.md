# setxor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sets.ts)

**Surfaces:** functions export

**Usage**

```ts
setxor(a: SortableOrScalarInput, b: SortableOrScalarInput, flagOrOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions, extraOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions): unknown[] | MatlabSetBinaryResult
```

**See Also:** [`intersect1d`](../i-1/intersect1d.md) · [`intersectSet`](../i-1/intersectSet.md) · [`isin`](../i-2/isin.md) · [`ismember`](../i-2/ismember.md) · [`ismembertol`](../i-2/ismembertol.md) · [`setdiff`](setdiff.md) · [`union`](../u-v/union.md) · [`union1d`](../u-v/union1d.md)
<!-- END GENERATED -->

Sorted symmetric difference of two arrays (`numpy.setxor1d`).

## Details

- Only values present in exactly one input survive. Repeated entries in one input produce a single copy in the sorted result.

## Examples

### Basic Examples

```ts
setxor([1, 2], [2, 3]); // => [1, 3]
```

### Scope

```ts
setxor([3, 3, 2, 1], [1, 4]); // => [2, 3, 4]
```

## See Also

[`setdiff`](setdiff.md).
