# permutationCycles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationCycles(perm: PermutationInput): CyclesObject
```

**See Also:** [`cycles`](../c-e/cycles.md) · [`findPermutation`](../f-g/findPermutation.md) · [`hammingDistance`](../h-m/hammingDistance.md) · [`inversePermutation`](../h-m/inversePermutation.md) · [`matchingDissimilarity`](../h-m/matchingDissimilarity.md) · [`permuteList`](permuteList.md) · [`signature`](../s-u/signature.md)
<!-- END GENERATED -->

Convert a permutation to its canonical disjoint-cycle decomposition.

## Details

- `permutationCycles(perm)` accepts a 0-based array or a `CyclesObject` and returns canonical cycles.
- Fixed points are omitted; each cycle starts at its smallest point and the cycles are sorted by their first point.

## Examples

### Basic Examples

```ts
permutationCycles([1, 2, 0]).cycles; // => [[0, 1, 2]]
permutationCycles([1, 0, 2]).cycles; // => [[0, 1]]
```

### Scope

```ts
permutationCycles([]).cycles; // => []
permutationCycles(
  cycles([
    [2, 3],
    [0, 1],
  ])
).cycles; // => [[0, 1], [2, 3]]
```

## See Also

[`cycles`](../c-e/cycles.md) for the constructor, [`permutationList`](permutationList.md) for the inverse conversion, and [`permutationOrder`](permutationOrder.md) for the order read from the cycles.
