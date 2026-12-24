# groupOrbits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupOrbits(group: GroupInput, points?: readonly number[]): number[][]
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Compute the orbits of a group action on points.

## Details

- `groupOrbits(group)` partitions `{0, ..., degree-1}` into disjoint orbits; an optional point list restricts the domain.
- Each orbit is sorted ascending and the orbits are sorted by their smallest element.
- Duplicate input points are ignored.

## Examples

### Basic Examples

```ts
groupOrbits(cyclicGroup(4)); // => [[0, 1, 2, 3]]
groupOrbits(dihedralGroup(4)); // => [[0, 1, 2, 3]]
```

### Scope

```ts
groupOrbits(permutationGroup([cycles([[0, 1]])]), [0, 1, 2]); // => [[0, 1], [2]]
```

## See Also

[`groupStabilizer`](groupStabilizer.md) for the complementary orbit-stabilizer relation and [`groupOrder`](groupOrder.md) for the orbit-size product.
