# containsOnly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
containsOnly<T>(list1: readonly T[] | (ArrayLike<T> & ArrayBufferView), list2: readonly T[] | (ArrayLike<T> & ArrayBufferView), test?: (a: T, b: T) => boolean): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](combinationTable.md) · [`containsAll`](containsAll.md) · [`containsAny`](containsAny.md) · [`containsExactly`](containsExactly.md)
<!-- END GENERATED -->

Test whether every element of one list belongs to another.

## Details

- `containsOnly(list1, list2)` is true when every element of `list1` occurs in `list2`; it is `containsAll(list2, list1)`.
- Order and multiplicity are ignored.

## Examples

### Basic Examples

```ts
containsOnly([1, 2, 1], [1, 2, 3]); // => true
containsOnly([1, 4], [1, 2, 3]); // => false
```

### Scope

```ts
containsOnly([], [1, 2]); // => true
```

## See Also

[`containsAll`](containsAll.md) for the reverse inclusion and [`subsetQ`](../s-u/subsetQ.md) for the set formulation.
