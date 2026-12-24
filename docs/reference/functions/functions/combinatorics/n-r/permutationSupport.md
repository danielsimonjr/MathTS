# permutationSupport

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationSupport(perm: PermutationInput): number[]
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md)
<!-- END GENERATED -->

List the points moved by a permutation in ascending order.

## Details

- `permutationSupport(perm)` returns the sorted points that are not fixed by `perm`.
- The identity gives `[]`.

## Examples

### Basic Examples

```ts
permutationSupport([1, 2, 0]); // => [0, 1, 2]
permutationSupport([1, 0, 2]); // => [0, 1]
```

### Scope

```ts
permutationSupport([]); // => []
permutationSupport(
  cycles([
    [0, 2],
    [1, 3],
  ])
); // => [0, 1, 2, 3]
```

## See Also

[`permutationLength`](permutationLength.md) for the support size and [`permutationMin`](permutationMin.md) and [`permutationMax`](permutationMax.md) for its ends.
