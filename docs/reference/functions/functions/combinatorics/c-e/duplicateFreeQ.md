# duplicateFreeQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
duplicateFreeQ<T>(list: readonly T[] | (ArrayLike<T> & ArrayBufferView), test?: (a: T, b: T) => boolean): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](combinationTable.md) · [`containsAll`](containsAll.md) · [`containsAny`](containsAny.md) · [`containsExactly`](containsExactly.md)
<!-- END GENERATED -->

Test whether all elements of a list are distinct.

## Details

- `duplicateFreeQ(list)` is true when no two elements are equal under structural equality.
- An optional equality predicate customizes the comparison; a list of length at most one gives true.

## Examples

### Basic Examples

```ts
duplicateFreeQ([1, 2, 3]); // => true
duplicateFreeQ([1, 2, 1]); // => false
```

### Scope

```ts
duplicateFreeQ([]); // => true
duplicateFreeQ([NaN, 1, NaN]); // => false
```

## See Also

[`deleteDuplicates`](deleteDuplicates.md) for removing duplicates and [`disjointQ`](disjointQ.md) for duplicates across lists.
