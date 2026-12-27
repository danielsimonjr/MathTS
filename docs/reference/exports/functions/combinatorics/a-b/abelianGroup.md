# abelianGroup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
abelianGroup(orders: readonly number[]): PermutationGroup
```

**See Also:** [`alternatingGroup`](alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](../f-g/groupActionBase.md) · [`groupCentralizer`](../f-g/groupCentralizer.md) · [`groupElementFromWord`](../f-g/groupElementFromWord.md) · [`groupElementPosition`](../f-g/groupElementPosition.md) · [`groupElementQ`](../f-g/groupElementQ.md)
<!-- END GENERATED -->

Construct a direct product of cyclic groups as a permutation group.

## Details

- `abelianGroup(orders)` returns `C_n1 × C_n2 × ... × C_nk` acting on the disjoint union of the cyclic factors.
- The order is the product of the factor orders and the degree is their sum; each factor contributes one cycle generator.
- The orders array must be non-empty and contain positive integers.

## Examples

### Basic Examples

```ts
groupOrder(abelianGroup([2, 3, 4])); // => 24n
abelianGroup([2, 3, 4]).degree; // => 9
```

### Scope

```ts
abelianGroup([2, 3, 4]).generators.length; // => 3
```

## See Also

[`cyclicGroup`](../c-e/cyclicGroup.md) for one factor, [`finiteAbelianGroupCount`](../f-g/finiteAbelianGroupCount.md) for counting abelian groups, and [`groupOrder`](../f-g/groupOrder.md) for the product order.
