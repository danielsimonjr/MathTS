# intersectingQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
intersectingQ<T>(...lists: readonly (readonly T[] | (ArrayLike<T> & ArrayBufferView))[]): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md)
<!-- END GENERATED -->

Test whether any two of several lists share an element.

## Details

- `intersectingQ(...lists)` is the negation of `disjointQ` for two or more lists.
- A single list gives false and zero arguments throws `TypeError`.

## Examples

### Basic Examples

```ts
intersectingQ([1, 2], [3, 4], [4, 5]); // => true
intersectingQ([1, 2], [3, 4]); // => false
```

### Scope

```ts
intersectingQ([1, 2]); // => false
```

## See Also

[`disjointQ`](../c-e/disjointQ.md) for pairwise disjointness and [`containsAny`](../c-e/containsAny.md) for two lists.
