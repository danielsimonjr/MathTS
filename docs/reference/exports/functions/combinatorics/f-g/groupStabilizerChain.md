# groupStabilizerChain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupStabilizerChain(group: GroupInput, base?: readonly number[]): StabilizerChainLevel[]
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Compute a Schreier–Sims stabilizer chain with base, orbits, and transversals.

## Details

- `groupStabilizerChain(group)` returns the levels `G^(0) >= G^(1) >= ...` with `basePoint`, `orbit`, `transversal`, `generators`, and `order`.
- An optional base array fixes the preferred base prefix.
- The product of the orbit lengths is the group order.

## Examples

### Basic Examples

```ts
groupStabilizerChain(symmetricGroup(3)).map((level) => level.basePoint); // => [0, 1]
groupStabilizerChain(symmetricGroup(3)).map((level) => level.order); // => [6n, 2n]
```

### Scope

```ts
groupStabilizerChain(cyclicGroup(4)).length; // => 1
```

## See Also

[`groupActionBase`](groupActionBase.md) for the base points, [`groupOrder`](groupOrder.md) for the product of orbit lengths, and [`groupStabilizer`](groupStabilizer.md) for individual stabilizers.
