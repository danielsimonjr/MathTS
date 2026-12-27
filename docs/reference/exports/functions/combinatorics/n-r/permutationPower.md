# permutationPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationPower(perm: readonly number[], n: number | bigint): number[]
permutationPower(perm: CyclesObject, n: number | bigint): CyclesObject
permutationPower(perm: PermutationInput, n: number | bigint): number[] | CyclesObject
permutationPower(perm: PermutationInput, n: number | bigint): number[] | CyclesObject
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md)
<!-- END GENERATED -->

Raise a permutation to an integer power.

## Details

- `permutationPower(perm, n)` returns `perm^n`; a negative exponent gives a power of the inverse and zero gives the identity.
- The result uses the input representation, array or `CyclesObject`, and its cost does not depend on `n`.

## Examples

### Basic Examples

```ts
permutationPower([1, 2, 0], 2); // => [2, 0, 1]
permutationPower([1, 2, 0], -1); // => [2, 0, 1]
```

### Scope

```ts
permutationPower([1, 2, 0], 0); // => [0, 1, 2]
permutationPower(cycles([[0, 1, 2]]), 2n).cycles; // => [[0, 2, 1]]
```

## See Also

[`permutationOrder`](permutationOrder.md) for the period and [`inversePermutation`](../h-m/inversePermutation.md) for the inverse.
