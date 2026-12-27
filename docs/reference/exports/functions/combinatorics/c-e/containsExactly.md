# containsExactly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
containsExactly<T>(list1: readonly T[] | (ArrayLike<T> & ArrayBufferView), list2: readonly T[] | (ArrayLike<T> & ArrayBufferView), test?: (a: T, b: T) => boolean): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](combinationTable.md) · [`containsAll`](containsAll.md) · [`containsAny`](containsAny.md) · [`containsNone`](containsNone.md)
<!-- END GENERATED -->

Test whether two lists have the same set of distinct elements.

## Details

- `containsExactly(list1, list2)` is true when each list contains every distinct element of the other.
- Order and multiplicity are ignored, so `[1, 2, 1]` and `[2, 1, 2]` give true.

## Examples

### Basic Examples

```ts
containsExactly([1, 2, 1], [2, 1, 2]); // => true
containsExactly([1, 2], [1, 2, 3]); // => false
```

### Scope

```ts
containsExactly([], []); // => true
```

## See Also

[`containsAll`](containsAll.md) for one-way inclusion and [`symmetricDifference`](../s-u/symmetricDifference.md) for the differing elements.
