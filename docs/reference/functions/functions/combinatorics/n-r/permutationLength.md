# permutationLength

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationLength(perm: PermutationInput): number
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md) · [`permutationPower`](permutationPower.md)
<!-- END GENERATED -->

Count the points moved by a permutation.

## Details

- `permutationLength(perm)` is the size of the support, not the length of the array representation.
- It accepts a permutation array or a `CyclesObject`; the identity has length 0.

## Examples

### Basic Examples

```ts
permutationLength([1, 2, 0]); // => 3
permutationLength(cycles([[0, 2]])); // => 2
```

### Scope

```ts
permutationLength([]); // => 0
permutationLength([0, 1, 2]); // => 0
```

## See Also

[`permutationSupport`](permutationSupport.md) for the moved points and [`permutationMax`](permutationMax.md) for the largest one.
