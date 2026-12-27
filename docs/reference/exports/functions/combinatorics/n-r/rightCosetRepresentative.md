# rightCosetRepresentative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rightCosetRepresentative(group: GroupInput, perm: PermutationInput): CyclesObject
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md)
<!-- END GENERATED -->

Find the canonical lexicographically smallest representative of a right coset.

## Details

- `rightCosetRepresentative(group, perm)` returns the element of the coset `H · perm` whose list form is lexicographically smallest.
- Two permutations lie in the same right coset exactly when their representatives are equal.
- It is found in one pass down a stabilizer chain rather than by enumerating the coset.

## Examples

### Basic Examples

```ts
rightCosetRepresentative(symmetricGroup(3), cycles([[0, 1, 2]])).cycles; // => []
rightCosetRepresentative(alternatingGroup(6), cycles([[0, 1, 2, 3, 4]])).cycles; // => []
```

### Scope

```ts
rightCosetRepresentative(symmetricGroup(3), cycles([[0, 1]])).cycles; // => []
```

## See Also

[`groupStabilizerChain`](../f-g/groupStabilizerChain.md) for the chain used by the algorithm and [`groupElements`](../f-g/groupElements.md) for an explicit coset enumeration.
