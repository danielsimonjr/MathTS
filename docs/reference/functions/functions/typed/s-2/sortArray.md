# sortArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sort.ts)

**Surfaces:** functions export

**Usage**

```ts
sortArray(a: SortableInput, axisOrOptions?: number | null | ArraySortDirection | ArraySortKind | ArraySortOptions, options?: ArraySortDirection | ArraySortKind | ArraySortOptions): NestedValues<unknown> | SortArrayResult
```

**See Also:** [`lexsort`](../l-3/lexsort.md) · [`partitionArray`](../p-1/partitionArray.md)
<!-- END GENERATED -->

Sort a 1-D array, ascending by default or descending with the direction flag.

## Details

- `a` — 1-D array.
- `direction` — `'asc'` (default) or `'desc'`.

## Examples

### Basic Examples

```ts
sortArray([3, 1, 2]); // => [1, 2, 3]
sortArray([3, 1, 2], 'desc'); // => [3, 2, 1]
```

## See Also

[[`order`](../o/order.md)](../o/order.md) returns positions, [[`sortrows`](sortrows.md)](sortrows.md) handles rows.
