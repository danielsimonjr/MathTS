# permutationListQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationListQ(expr: unknown): expr is number[]
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md) · [`permutationPower`](permutationPower.md)
<!-- END GENERATED -->

Test whether an array is a permutation of 0 through n - 1.

## Details

- `permutationListQ(expr)` is true when the array contains each of `0, 1, ..., length-1` exactly once.
- The empty array is true; repeated or out-of-range entries give false.

## Examples

### Basic Examples

```ts
permutationListQ([1, 2, 0]); // => true
permutationListQ([0, 0]); // => false
```

### Scope

```ts
permutationListQ([]); // => true
permutationListQ([1, 0]); // => true
```

## See Also

[`permutationList`](permutationList.md) for the list form and [`permutationCyclesQ`](permutationCyclesQ.md) for the cycle form.
