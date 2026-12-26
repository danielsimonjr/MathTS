# deleteAdjacentDuplicates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
deleteAdjacentDuplicates<T>(list: readonly T[] | (ArrayLike<T> & ArrayBufferView), test?: (a: T, b: T) => boolean): T[]
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](combinationTable.md) · [`containsAll`](containsAll.md) · [`containsAny`](containsAny.md) · [`containsExactly`](containsExactly.md)
<!-- END GENERATED -->

Collapse runs of consecutive equal elements to their first element.

## Details

- `deleteAdjacentDuplicates(list)` keeps the first element of each maximal run of equal adjacent elements.
- Non-adjacent duplicates are preserved, so `[1, 1, 2, 1]` becomes `[1, 2, 1]`.
- An optional binary equality predicate customizes comparison.

## Examples

### Basic Examples

```ts
deleteAdjacentDuplicates([1, 1, 2, 2, 2, 1, 3, 3]); // => [1, 2, 1, 3]
deleteAdjacentDuplicates([]); // => []
```

### Scope

```ts
deleteAdjacentDuplicates(['a', 'A', 'b'], (x, y) => x.toLowerCase() === y.toLowerCase()); // => ["a", "b"]
```

### Applications

Compress repeated sensor states while keeping each return to a previous state.

```ts
deleteAdjacentDuplicates(['off', 'on', 'on', 'off']); // => ['off', 'on', 'off']
```

## See Also

[`deleteDuplicates`](deleteDuplicates.md) for duplicates anywhere in the list.
