# containsAny

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
containsAny<T>(list1: readonly T[] | (ArrayLike<T> & ArrayBufferView), list2: readonly T[] | (ArrayLike<T> & ArrayBufferView), test?: (a: T, b: T) => boolean): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](combinationTable.md) · [`containsAll`](containsAll.md) · [`containsExactly`](containsExactly.md) · [`containsNone`](containsNone.md)
<!-- END GENERATED -->

Test whether two lists share at least one element.

## Details

- `containsAny(list1, list2)` is true when at least one element occurs in both lists.
- An optional equality predicate customizes comparison; two empty lists give false.

## Examples

### Basic Examples

```ts
containsAny([1, 2], [2, 3]); // => true
containsAny([1, 2], [3, 4]); // => false
```

### Scope

```ts
containsAny([], []); // => false
```

## See Also

[`containsAll`](containsAll.md) for inclusion, [`disjointQ`](disjointQ.md) for the negation, and [`intersectingQ`](../h-m/intersectingQ.md) for several lists.
