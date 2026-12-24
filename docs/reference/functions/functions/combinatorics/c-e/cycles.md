# cycles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cycles(cycleList: readonly (readonly number[])[]): CyclesObject
```

**See Also:** [`findPermutation`](../f-g/findPermutation.md) · [`hammingDistance`](../h-m/hammingDistance.md) · [`inversePermutation`](../h-m/inversePermutation.md) · [`matchingDissimilarity`](../h-m/matchingDissimilarity.md) · [`permutationCycles`](../n-r/permutationCycles.md) · [`permuteList`](../n-r/permuteList.md) · [`signature`](../s-u/signature.md)
<!-- END GENERATED -->

Construct a canonical permutation object from disjoint cycles.

## Details

- `cycles(cycleList)` returns a `CyclesObject` with fixed points omitted, each cycle rotated to its smallest point, and cycles sorted by first point.
- The cycles must be disjoint and contain non-negative safe integers; a duplicate point throws `RangeError`.
- The empty list is the identity.

## Examples

### Basic Examples

```ts
cycles([[2, 0], [1]]).cycles; // => [[0, 2]]
cycles([[1, 0, 2]]).cycles; // => [[0, 2, 1]]
```

### Scope

```ts
cycles([]).cycles; // => []
cycles([
  [0, 1],
  [2, 3],
]).cycles; // => [[0, 1], [2, 3]]
```

## See Also

[`permutationCycles`](../n-r/permutationCycles.md) for conversion from a list, [`permutationList`](../n-r/permutationList.md) for the inverse, and [`permutationProduct`](../n-r/permutationProduct.md) for composition.
