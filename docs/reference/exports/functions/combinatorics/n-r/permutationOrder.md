# permutationOrder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationOrder(perm: PermutationInput): bigint
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationPower`](permutationPower.md)
<!-- END GENERATED -->

Compute the order of a permutation as the least common multiple of its cycle lengths.

## Details

- `permutationOrder(perm)` returns the smallest `m > 0` with `perm^m` the identity.
- It is the exact bigint LCM of the cycle lengths; the identity has order 1.

## Examples

### Basic Examples

```ts
permutationOrder([1, 2, 0]); // => 3n
permutationOrder(
  cycles([
    [0, 1],
    [2, 3],
  ])
); // => 2n
```

### Scope

```ts
permutationOrder([]); // => 1n
permutationOrder([1, 0]); // => 2n
```

### Applications

A pair of independent rotations of lengths two and three first return together after six steps.

```ts
permutationOrder(
  cycles([
    [0, 1],
    [2, 3, 4],
  ])
); // => 6n
```

## See Also

[`permutationPower`](permutationPower.md) for applying a power and [`permutationCycles`](permutationCycles.md) for the cycle lengths.
