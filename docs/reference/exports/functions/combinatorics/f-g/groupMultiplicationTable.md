# groupMultiplicationTable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupMultiplicationTable(group: GroupInput): number[][]
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Compute the Cayley multiplication table of a finite group.

## Details

- `groupMultiplicationTable(group)` returns `M[i][j] = k` where `elements[i] · elements[j] = elements[k]` in the `groupElements` order.
- The identity is at index 0, so the first row and column are `0, 1, ..., n-1`.
- The group order must not exceed 512.

## Examples

### Basic Examples

```ts
groupMultiplicationTable(cyclicGroup(3)); // => [[0, 1, 2], [1, 2, 0], [2, 0, 1]]
groupMultiplicationTable(cyclicGroup(3)).length; // => 3
```

### Scope

```ts
groupMultiplicationTable(symmetricGroup(3))[0]; // => [0, 1, 2, 3, 4, 5]
```

## See Also

[`groupElements`](groupElements.md) for the ordering and [`groupOrder`](groupOrder.md) for the table size.
