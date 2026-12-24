# deleteDuplicates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
deleteDuplicates<T>(list: readonly T[] | (ArrayLike<T> & ArrayBufferView), test?: (a: T, b: T) => boolean): T[]
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](combinationTable.md) · [`containsAll`](containsAll.md) · [`containsAny`](containsAny.md) · [`containsExactly`](containsExactly.md)
<!-- END GENERATED -->

Keep the first occurrence of each distinct element.

## Details

- `deleteDuplicates(list)` removes later duplicates while preserving first-occurrence order.
- It uses structural equality and handles `NaN`; typed arrays return a plain array.
- An optional binary equality predicate customizes comparison.

## Examples

### Basic Examples

```ts
deleteDuplicates([3, 1, 3, 2, 1]); // => [3, 1, 2]
deleteDuplicates([1, 2, 3, 4, 5], (a, b) => a % 2 === b % 2); // => [1, 2]
```

### Scope

```ts
deleteDuplicates(new Float64Array([3, 1, 3, 2])); // => [3, 1, 2]
deleteDuplicates([NaN, 1, NaN, -0, +0]); // => [NaN, 1, -0]
```

## See Also

[`deleteAdjacentDuplicates`](deleteAdjacentDuplicates.md) for runs only and [`duplicateFreeQ`](duplicateFreeQ.md) for a duplicate test.
