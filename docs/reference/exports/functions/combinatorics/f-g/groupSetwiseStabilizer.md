# groupSetwiseStabilizer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupSetwiseStabilizer(group: GroupInput, subset: readonly number[]): PermutationGroup
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Compute the subgroup that preserves a set of points as a set.

## Details

- `groupSetwiseStabilizer(group, subset)` returns the elements that map `subset` to itself, allowing its points to permute.
- It uses a base-prefixed BSGS backtrack search over the subset points, then adds the pointwise stabilizer.
- An empty or full subset returns the whole group; a one-point subset returns the ordinary stabilizer.

## Examples

### Basic Examples

```ts
groupOrder(groupSetwiseStabilizer(symmetricGroup(4), [0, 1, 2])); // => 6n
groupOrder(groupStabilizer(symmetricGroup(4), [0, 1, 2])); // => 1n
```

### Scope

```ts
groupOrder(groupSetwiseStabilizer(symmetricGroup(4), [0, 1])); // => 4n
```

## See Also

[`groupStabilizer`](groupStabilizer.md) for pointwise fixing and [`groupOrder`](groupOrder.md) for comparing the two subgroup sizes.
