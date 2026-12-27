# noneTrue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
noneTrue<T>(list: readonly T[] | (ArrayLike<T> & ArrayBufferView), predicate: (item: T, index: number) => boolean): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md)
<!-- END GENERATED -->

Test whether a predicate holds for no element of a list.

## Details

- `noneTrue(list, predicate)` is true when `predicate(item, index)` is false for every element.
- It is vacuously true for an empty list.

## Examples

### Basic Examples

```ts
noneTrue([1, 3, 5], (x) => x % 2 === 0); // => true
noneTrue([1, 2, 5], (x) => x % 2 === 0); // => false
```

### Scope

```ts
noneTrue([], () => true); // => true
```

## See Also

[`allTrue`](../a-b/allTrue.md) and [`anyTrue`](../a-b/anyTrue.md) for the other quantifiers.
