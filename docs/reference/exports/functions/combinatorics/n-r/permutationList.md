# permutationList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationList(perm: PermutationInput, length?: number): number[]
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md) · [`permutationPower`](permutationPower.md)
<!-- END GENERATED -->

Convert a permutation to its 0-based list form.

## Details

- `permutationList(perm)` returns `p` with `p[i]` the image of `i`, using the shortest length that holds the permutation.
- The optional `length` pads or restricts the result; a moved point beyond it throws `RangeError`.

## Examples

### Basic Examples

```ts
permutationList(cycles([[0, 2]]), 4); // => [2, 1, 0, 3]
permutationList([1, 2, 0]); // => [1, 2, 0]
```

### Scope

```ts
permutationList(cycles([[0, 2]])); // => [2, 1, 0]
```

### Properties and Relations

Cycle notation drops trailing fixed points. Supply the original length to restore them.

```ts
const swap = permutationCycles([1, 0, 2]);
permutationList(swap); // => [1, 0]
permutationList(swap, 3); // => [1, 0, 2]
```

## See Also

[`permutationCycles`](permutationCycles.md) for the inverse conversion and [`permutationListQ`](permutationListQ.md) for validation.
