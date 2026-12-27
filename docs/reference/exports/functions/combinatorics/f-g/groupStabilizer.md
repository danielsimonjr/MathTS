# groupStabilizer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupStabilizer(group: GroupInput, points: number | readonly number[]): PermutationGroup
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Compute the subgroup that fixes one or more points.

## Details

- `groupStabilizer(group, points)` returns the subgroup fixing every listed point; a single point or an array is accepted.
- Repeated points are deduplicated, and points beyond the degree are ignored.
- The orbit-stabilizer theorem gives `|orbit| · |stabilizer| = |group|`.

## Examples

### Basic Examples

```ts
groupOrder(groupStabilizer(mathieuGroupM11(), [0, 1, 2])); // => 8n
groupOrder(groupStabilizer(mathieuGroupM24(), 0)); // => 10200960n
```

### Scope

```ts
groupOrder(groupStabilizer(symmetricGroup(4), 0)); // => 6n
```

## See Also

[`groupSetwiseStabilizer`](groupSetwiseStabilizer.md) for setwise fixing and [`groupOrbits`](groupOrbits.md) for the orbit-stabilizer relation.
