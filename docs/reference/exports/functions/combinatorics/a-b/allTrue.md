# allTrue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
allTrue<T>(list: readonly T[] | (ArrayLike<T> & ArrayBufferView), predicate: (item: T, index: number) => boolean): boolean
```

**See Also:** [`allMatch`](allMatch.md) · [`anyMatch`](anyMatch.md) · [`anyTrue`](anyTrue.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md) · [`containsNone`](../c-e/containsNone.md)
<!-- END GENERATED -->

Test whether a predicate holds for every element of a list.

## Details

- `allTrue(list, predicate)` returns true when `predicate(item, index)` is true for every element.
- It is vacuously true for an empty list; the predicate must be a function.

## Examples

### Basic Examples

```ts
allTrue([2, 4, 6], (x) => x % 2 === 0); // => true
allTrue([2, 3, 6], (x) => x % 2 === 0); // => false
```

### Scope

```ts
allTrue([], () => false); // => true
```

## See Also

[`anyTrue`](anyTrue.md) and [`noneTrue`](../n-r/noneTrue.md) for the other quantifiers and [`allMatch`](allMatch.md) for pattern-based matching.
