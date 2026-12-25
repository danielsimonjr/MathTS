# partitionArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sort.ts)

**Surfaces:** functions export

**Usage**

```ts
partitionArray(a: SortableInput, kth: number | readonly number[] | NumericTypedArray, axisOrOptions?: number | null | ArrayPartitionOptions, options?: ArrayPartitionOptions): NestedValues<unknown>
```

**See Also:** [`lexsort`](../l-3/lexsort.md) · [`sortArray`](../s-2/sortArray.md)
<!-- END GENERATED -->

Partition an array around a pivot value (`numpy.partition`-style).

## Details

- `a` — 1-D array.
- `k` — Pivot rank; entries left of it are smaller, right of it larger.

## Examples

### Basic Examples

```ts
partitionArray([3, 1, 2, 4], 1); // => [1, 2, 3, 4]
```

## See Also

[`sortArray`](../s-2/sortArray.md) fully sorts.
