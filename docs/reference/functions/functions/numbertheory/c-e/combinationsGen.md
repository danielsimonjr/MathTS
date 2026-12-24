# combinationsGen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/extra.ts)

**Surfaces:** functions export

**Usage**

```ts
combinationsGen<T>(arr: readonly T[], k: number): T[][]
```

**See Also:** [`continuedFraction`](continuedFraction.md) · [`discreteLog`](discreteLog.md) · [`eulerNumbers`](eulerNumbers.md) · [`kroneckerSymbol`](../i-l/kroneckerSymbol.md) · [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) · [`permutationsGen`](../p-q/permutationsGen.md) · [`primitiveRoot`](../p-q/primitiveRoot.md) · [`stirlingS1`](../r-t/stirlingS1.md)
<!-- END GENERATED -->

Enumerate every k-element combination of an array as tuples in index order.

## Details

- `combinationsGen(arr, k)` returns all length-`k` subsequences of `arr`; for sorted input the tuples are in lexicographic order.
- The result has `binomial(arr.length, k)` entries, each a new array, and `k = 0` gives one empty tuple.
- `k` must be an integer between 0 and `arr.length` inclusive, otherwise an `Error` is thrown.

## Examples

### Basic Examples

```ts
combinationsGen([1, 2, 3], 2); // => [[1, 2], [1, 3], [2, 3]]
combinationsGen([1, 2, 3], 3); // => [[1, 2, 3]]
```

### Scope

```ts
combinationsGen([1, 2, 3], 0); // => [[]]
combinationsGen([1, 2, 3, 4], 2).length; // => 6
```

## See Also

[`permutationsGen`](../p-q/permutationsGen.md) for ordered arrangements and [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) for partitions of an integer.
