# permutationMax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationMax(perm: PermutationInput): number
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md) · [`permutationPower`](permutationPower.md)
<!-- END GENERATED -->

Find the largest point moved by a permutation.

## Details

- `permutationMax(perm)` returns the largest moved point, or -1 for the identity.
- It is one less than the cycle degree.

## Examples

### Basic Examples

```ts
permutationMax([1, 2, 0]); // => 2
permutationMax([1, 0, 2]); // => 1
```

### Scope

```ts
permutationMax([]); // => -1
permutationMax([0, 1, 2]); // => -1
```

## See Also

[`permutationMin`](permutationMin.md) for the smallest moved point and [`permutationSupport`](permutationSupport.md) for all of them.
