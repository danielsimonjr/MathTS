# ordering

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ordering<T>(list: readonly T[] | (ArrayLike<T> & ArrayBufferView), n?: number, comparator?: (a: T, b: T) => number): number[]
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md)
<!-- END GENERATED -->

Return the indices that sort a list into ascending order.

## Details

- `ordering(list)` returns a stable 0-based argsort using canonical natural order.
- `ordering(list, n)` with `n > 0` returns the indices of the `n` smallest elements; a negative `n` returns the indices of the `|n|` largest.
- An optional comparator customizes the order; `n = 0` gives `[]`.

## Examples

### Basic Examples

```ts
ordering([3, 1, 2]); // => [1, 2, 0]
ordering([2, 1, 2, 1]); // => [1, 3, 0, 2]
```

### Scope

```ts
ordering([30, 10, 40, 20], 2); // => [1, 3]
ordering([30, 10, 40, 20], -2); // => [0, 2]
```

### Properties and Relations

```ts
ordering([NaN, Infinity, -Infinity, 0]); // => [2, 3, 1, 0]
```

### Applications

Sort labels by their corresponding measurements. Tied labels retain their original order.

```ts
const labels = ['east', 'west', 'north'];
ordering([18, 12, 12]).map((i) => labels[i]); // => ['west', 'north', 'east']
```

## See Also

[`permutationList`](permutationList.md) for converting an ordering to a permutation and [`permuteList`](permuteList.md) for applying it.
