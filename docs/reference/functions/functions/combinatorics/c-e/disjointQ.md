# disjointQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
disjointQ<T>(...lists: readonly (readonly T[] | (ArrayLike<T> & ArrayBufferView))[]): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](combinationTable.md) · [`containsAll`](containsAll.md) · [`containsAny`](containsAny.md) · [`containsExactly`](containsExactly.md)
<!-- END GENERATED -->

Test whether a collection of lists is pairwise disjoint.

## Details

- `disjointQ(...lists)` is true when no element occurs in more than one list.
- Repeats inside one list do not matter; a single list is always disjoint, while zero arguments throws `TypeError`.
- Structural equality handles nested values and `NaN`.

## Examples

### Basic Examples

```ts
disjointQ([1, 2], [3, 4], [5, 6]); // => true
disjointQ([1, 2], [3, 4], [4, 5]); // => false
```

### Scope

```ts
disjointQ([1, 1], [2, 2]); // => true
disjointQ([1, 2]); // => true
```

## See Also

[`intersectingQ`](../h-m/intersectingQ.md) for the negation, [`containsAny`](containsAny.md) for two-list overlap, and [`symmetricDifference`](../s-u/symmetricDifference.md) for the differing elements.
