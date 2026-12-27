# findPermutation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
findPermutation<T>(expr1: readonly T[], expr2?: readonly T[]): CyclesObject
```

**See Also:** [`cycles`](../c-e/cycles.md) · [`hammingDistance`](../h-m/hammingDistance.md) · [`inversePermutation`](../h-m/inversePermutation.md) · [`matchingDissimilarity`](../h-m/matchingDissimilarity.md) · [`permutationCycles`](../n-r/permutationCycles.md) · [`permuteList`](../n-r/permuteList.md) · [`signature`](../s-u/signature.md)
<!-- END GENERATED -->

Find the permutation that sorts one list or rearranges it into another.

## Details

- `findPermutation(expr1)` returns the cycles that sort `expr1` into canonical ascending order.
- `findPermutation(expr1, expr2)` returns the permutation that rearranges `expr1` into `expr2`; the inputs must have the same multiset of elements.
- The result is a canonical `CyclesObject`, and `permuteList(expr1, result)` gives the sorted or target list.

## Examples

### Basic Examples

```ts
permuteList([3, 1, 2], findPermutation([3, 1, 2])); // => [1, 2, 3]
permutationList(findPermutation([3, 1, 2])); // => [2, 0, 1]
```

### Scope

```ts
permutationList(findPermutation(['b', 'a'], ['a', 'b'])); // => [1, 0]
```

## See Also

[`permuteList`](../n-r/permuteList.md) for applying the permutation, [`permutationCycles`](../n-r/permutationCycles.md) for converting a list to cycles, and [`ordering`](../n-r/ordering.md) for the sort indices.
