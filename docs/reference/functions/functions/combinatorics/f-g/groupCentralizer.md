# groupCentralizer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupCentralizer(group: GroupInput, target: PermutationInput | PermutationGroup): PermutationGroup
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md) · [`groupElementQ`](groupElementQ.md)
<!-- END GENERATED -->

Compute the centralizer of a permutation or subgroup inside a group.

## Details

- `groupCentralizer(group, target)` returns the elements of `group` that commute with `target`.
- The target can be one permutation or a subgroup, in which case the centralizer is computed generator by generator.

## Examples

### Basic Examples

```ts
groupOrder(groupCentralizer(symmetricGroup(3), cycles([[0, 1]]))); // => 2n
groupOrder(groupCentralizer(symmetricGroup(3), symmetricGroup(2))); // => 2n
```

### Scope

```ts
groupCentralizer(symmetricGroup(3), cycles([[0, 1]])).generators.length; // => 1
```

## See Also

[`groupStabilizer`](groupStabilizer.md) for the related stabilizer and [`groupOrder`](groupOrder.md) for the centralizer size.
