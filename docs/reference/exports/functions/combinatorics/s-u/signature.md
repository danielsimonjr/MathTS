# signature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
signature(input: readonly unknown[] | CyclesObject): -1 | 0 | 1
```

**See Also:** [`cycles`](../c-e/cycles.md) · [`findPermutation`](../f-g/findPermutation.md) · [`hammingDistance`](../h-m/hammingDistance.md) · [`inversePermutation`](../h-m/inversePermutation.md) · [`matchingDissimilarity`](../h-m/matchingDissimilarity.md) · [`permutationCycles`](../n-r/permutationCycles.md) · [`permuteList`](../n-r/permuteList.md)
<!-- END GENERATED -->

Compute the parity sign of a permutation.

## Details

- `signature(input)` returns 1 for an even permutation, -1 for an odd permutation, and 0 when a list has a repeated element.
- For a `CyclesObject` the sign is `(-1)^(sum of (cycleLength - 1))`; for a list it counts the cycles of the ordering permutation.
- The empty list has signature 1.

## Examples

### Basic Examples

```ts
signature([1, 2, 0]); // => 1
signature([1, 0, 2]); // => -1
```

### Scope

```ts
signature([1, 2, 1]); // => 0
signature([]); // => 1
```

### Properties and Relations

```ts
signature(
  cycles([
    [0, 1],
    [2, 3],
  ])
); // => 1
```

## See Also

[`permutationCycles`](../n-r/permutationCycles.md) for the cycle decomposition and [`permutationOrder`](../n-r/permutationOrder.md) for the order.
