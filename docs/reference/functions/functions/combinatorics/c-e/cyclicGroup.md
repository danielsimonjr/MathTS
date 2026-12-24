# cyclicGroup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cyclicGroup(n: number): PermutationGroup
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`dihedralGroup`](dihedralGroup.md) · [`groupActionBase`](../f-g/groupActionBase.md) · [`groupCentralizer`](../f-g/groupCentralizer.md) · [`groupElementFromWord`](../f-g/groupElementFromWord.md) · [`groupElementPosition`](../f-g/groupElementPosition.md) · [`groupElementQ`](../f-g/groupElementQ.md)
<!-- END GENERATED -->

Construct the cyclic permutation group C_n.

## Details

- `cyclicGroup(n)` returns the cyclic group of order `n` acting on `{0, ..., n-1}`.
- It has one generator, the `n`-cycle, except `C_1`, which has no generators.

## Examples

### Basic Examples

```ts
groupOrder(cyclicGroup(12)); // => 12n
cyclicGroup(12).degree; // => 12
```

### Scope

```ts
cyclicGroup(12).generators.length; // => 1
cyclicGroup(1).generators.length; // => 0
```

## See Also

[`abelianGroup`](../a-b/abelianGroup.md) for direct products and [`dihedralGroup`](dihedralGroup.md) for the symmetry group of an n-gon.
