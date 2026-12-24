# groupActionBase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupActionBase(group: GroupInput): number[]
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md) · [`groupElementQ`](groupElementQ.md)
<!-- END GENERATED -->

Find a base for the action of a permutation group.

## Details

- `groupActionBase(group)` returns points whose pointwise stabilizer in the group is trivial.
- The base comes from the levels of a Schreier–Sims stabilizer chain.
- A group that is only symbolic, without generators, throws `RangeError`.

## Examples

### Basic Examples

```ts
groupActionBase(symmetricGroup(3)); // => [0, 1]
groupActionBase(cyclicGroup(4)); // => [0]
```

### Scope

```ts
groupActionBase(dihedralGroup(4)); // => [0, 1]
```

## See Also

[`groupStabilizerChain`](groupStabilizerChain.md) for the chain that supplies the base and [`groupStabilizer`](groupStabilizer.md) for fixing base points.
