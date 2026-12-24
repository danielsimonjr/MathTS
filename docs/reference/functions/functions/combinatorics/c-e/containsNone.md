# containsNone

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
containsNone<T>(list1: readonly T[] | (ArrayLike<T> & ArrayBufferView), list2: readonly T[] | (ArrayLike<T> & ArrayBufferView), test?: (a: T, b: T) => boolean): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](combinationTable.md) · [`containsAll`](containsAll.md) · [`containsAny`](containsAny.md) · [`containsExactly`](containsExactly.md)
<!-- END GENERATED -->

Test whether two lists have no element in common.

## Details

- `containsNone(list1, list2)` is the negation of `containsAny`.
- An optional equality predicate customizes comparison.

## Examples

### Basic Examples

```ts
containsNone([1, 2], [3, 4]); // => true
containsNone([1, 2], [2, 4]); // => false
```

### Scope

```ts
containsNone([], [1]); // => true
```

## See Also

[`containsAny`](containsAny.md) for overlap and [`disjointQ`](disjointQ.md) for pairwise disjointness of several lists.
