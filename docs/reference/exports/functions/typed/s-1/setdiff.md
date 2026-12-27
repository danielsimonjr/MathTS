# setdiff

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sets.ts)

**Surfaces:** functions export

**Usage**

```ts
setdiff(a: SortableOrScalarInput, b: SortableOrScalarInput, flagOrOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions, extraOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions): unknown[] | MatlabSetDiffResult
```

**See Also:** [`intersect1d`](../i-1/intersect1d.md) · [`intersectSet`](../i-1/intersectSet.md) · [`isin`](../i-2/isin.md) · [`ismember`](../i-2/ismember.md) · [`ismembertol`](../i-2/ismembertol.md) · [`setxor`](setxor.md) · [`union`](../u-v/union.md) · [`union1d`](../u-v/union1d.md)
<!-- END GENERATED -->

Sorted elements of the first array missing from the second (`numpy.setdiff1d`).

## Details

- The default result contains each surviving value once and in sorted order. One occurrence in the second input excludes every copy in the first.

## Examples

### Basic Examples

```ts
setdiff([1, 2, 3], [2]); // => [1, 3]
```

### Scope

```ts
setdiff([3, 3, 2, 1], [1]); // => [2, 3]
```

## See Also

[`setxor`](setxor.md) is the symmetric difference.
