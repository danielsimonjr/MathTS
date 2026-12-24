# anyTrue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
anyTrue<T>(list: readonly T[] | (ArrayLike<T> & ArrayBufferView), predicate: (item: T, index: number) => boolean): boolean
```

**See Also:** [`allMatch`](allMatch.md) · [`allTrue`](allTrue.md) · [`anyMatch`](anyMatch.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md) · [`containsNone`](../c-e/containsNone.md)
<!-- END GENERATED -->

Test whether a predicate holds for at least one element of a list.

## Details

- `anyTrue(list, predicate)` returns true when `predicate(item, index)` is true for some element.
- It returns false for an empty list.

## Examples

### Basic Examples

```ts
anyTrue([1, 3, 4], (x) => x % 2 === 0); // => true
anyTrue([1, 3, 5], (x) => x % 2 === 0); // => false
```

### Scope

```ts
anyTrue([], () => true); // => false
```

## See Also

[`allTrue`](allTrue.md) and [`noneTrue`](../n-r/noneTrue.md) for the other quantifiers.
