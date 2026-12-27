# uniqueElements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/list-sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/list-sets.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
uniqueElements<T>(lists: readonly (readonly T[])[], test?: (a: T, b: T) => boolean): T[][]
```

**See Also:** [`subsetQ`](subsetQ.md) · [`symmetricDifference`](symmetricDifference.md)
<!-- END GENERATED -->

Find the elements that are unique to each list.

## Details

- `uniqueElements(lists)` returns one array per input list, containing its distinct elements that occur in no other list.
- The order is the order of first appearance within each list; repeats inside a list are collapsed.
- An optional equality predicate customizes the comparison.

## Examples

### Basic Examples

```ts
uniqueElements([
  [1, 1, 2, 3],
  [2, 4],
  [3, 5],
]); // => [[1], [4], [5]]
uniqueElements([[3, 1, 3]]); // => [[3, 1]]
```

### Scope

```ts
uniqueElements([]); // => []
uniqueElements([[], [1]]); // => [[], [1]]
```

## See Also

[`symmetricDifference`](symmetricDifference.md) for the combined odd-count set and [`deleteDuplicates`](../c-e/deleteDuplicates.md) for the distinct elements of one list.
