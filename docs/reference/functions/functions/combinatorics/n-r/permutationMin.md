# permutationMin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationMin(perm: PermutationInput): number
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationOrder`](permutationOrder.md) · [`permutationPower`](permutationPower.md)
<!-- END GENERATED -->

Find the smallest point moved by a permutation.

## Details

- `permutationMin(perm)` returns the smallest moved point, or `Infinity` for the identity.

## Examples

### Basic Examples

```ts
permutationMin([1, 2, 0]); // => 0
permutationMin([2, 0, 1]); // => 0
```

### Scope

```ts
permutationMin([]); // => Infinity
permutationMin([0, 1, 2]); // => Infinity
```

## See Also

[`permutationMax`](permutationMax.md) for the largest moved point and [`permutationSupport`](permutationSupport.md) for the full support.
