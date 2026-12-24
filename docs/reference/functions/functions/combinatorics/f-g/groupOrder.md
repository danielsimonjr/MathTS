# groupOrder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupOrder(group: GroupInput): bigint
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Return the exact order of a finite permutation group as a bigint.

## Details

- `groupOrder(group)` returns `knownOrder` for named groups and otherwise computes the order with deterministic Schreier–Sims.
- It accepts a `PermutationGroup` or a plain array of generator permutations.

## Examples

### Basic Examples

```ts
groupOrder(cyclicGroup(7)); // => 7n
groupOrder(symmetricGroup(5)); // => 120n
```

### Scope

```ts
groupOrder(dihedralGroup(7).generators); // => 14n
groupOrder(abelianGroup([2, 3, 4])); // => 24n
```

## See Also

[`groupElements`](groupElements.md) for the list whose length is the order and [`groupStabilizerChain`](groupStabilizerChain.md) for the order computation.
