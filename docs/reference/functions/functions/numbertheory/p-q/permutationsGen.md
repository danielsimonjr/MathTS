# permutationsGen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/extra.ts)

**Surfaces:** functions export

**Usage**

```ts
permutationsGen<T>(arr: readonly T[], k: number = arr.length): T[][]
```

**See Also:** [`combinationsGen`](../c-e/combinationsGen.md) · [`continuedFraction`](../c-e/continuedFraction.md) · [`discreteLog`](../c-e/discreteLog.md) · [`eulerNumbers`](../c-e/eulerNumbers.md) · [`kroneckerSymbol`](../i-l/kroneckerSymbol.md) · [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) · [`primitiveRoot`](primitiveRoot.md) · [`stirlingS1`](../r-t/stirlingS1.md)
<!-- END GENERATED -->

Enumerate the ordered length-k arrangements of an array as tuples.

## Details

- `permutationsGen(arr, k)` returns every ordered selection of `k` distinct positions of `arr`; `k` defaults to `arr.length`.
- The result contains `n! / (n - k)!` tuples in lexicographic order of the selected indices.
- `k` must be an integer from 0 to `arr.length`; `k = 0` gives one empty tuple.

## Examples

### Basic Examples

```ts
permutationsGen([1, 2, 3], 2); // => [[1, 2], [1, 3], [2, 1], [2, 3], [3, 1], [3, 2]]
permutationsGen([1, 2, 3]); // => [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
```

### Scope

```ts
permutationsGen([1, 2, 3], 0); // => [[]]
permutationsGen([1, 2, 3, 4], 2).length; // => 12
```

## See Also

[`combinationsGen`](../c-e/combinationsGen.md) for unordered selections and [`permutationList`](../../combinatorics/n-r/permutationList.md), when present, for a predicate on arrangements.
