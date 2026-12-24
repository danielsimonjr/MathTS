# permutationProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationProduct(...perms: readonly [readonly number[], ...(readonly number[])[]]): number[]
permutationProduct(...perms: readonly CyclesObject[]): CyclesObject
permutationProduct(...perms: readonly PermutationInput[]): number[] | CyclesObject
permutationProduct(...perms: readonly PermutationInput[]): number[] | CyclesObject
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md)
<!-- END GENERATED -->

Compose permutations from left to right.

## Details

- `permutationProduct(p, q)` maps `i` to `q[p[i]]`; the leftmost permutation is applied first.
- Shorter array arguments are padded with fixed points; no argument gives the identity.
- It returns an array when every argument is an array and a `CyclesObject` otherwise.

## Examples

### Basic Examples

```ts
permutationProduct([1, 0], [0, 2, 1]); // => [2, 0, 1]
permutationProduct(cycles([[0, 1]]), cycles([[1, 2]])).cycles; // => [[0, 2, 1]]
```

### Scope

```ts
permutationProduct(); // => {"type":"Cycles","cycles":[]}
```

## See Also

[`permutationReplace`](permutationReplace.md) for relabelling, [`permuteList`](permuteList.md) for applying a permutation, and [`permutationGroup`](permutationGroup.md) for the generated group.
