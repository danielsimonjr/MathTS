# containsAll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
containsAll<T>(list1: readonly T[] | (ArrayLike<T> & ArrayBufferView), list2: readonly T[] | (ArrayLike<T> & ArrayBufferView), test?: (a: T, b: T) => boolean): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](combinationTable.md) · [`containsAny`](containsAny.md) · [`containsExactly`](containsExactly.md) · [`containsNone`](containsNone.md)
<!-- END GENERATED -->

Test whether a list contains every element of another list.

## Details

- `containsAll(list1, list2)` is true when each element of `list2` occurs in `list1`, ignoring order and multiplicity.
- An optional equality predicate customizes comparison.

## Examples

### Basic Examples

```ts
containsAll([1, 2, 3], [3, 1]); // => true
containsAll([1, 2], [1, 3]); // => false
```

### Scope

```ts
containsAll(['A', 'B'], ['a'], (x, y) => x.toLowerCase() === y.toLowerCase()); // => true
```

## See Also

[`subsetQ`](../s-u/subsetQ.md) for the Wolfram argument order, [`containsOnly`](containsOnly.md) for the reverse inclusion, and [`containsAny`](containsAny.md) for overlap.
