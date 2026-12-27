# groupElements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupElements(group: GroupInput): CyclesObject[]
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Enumerate every element of a finite permutation group.

## Details

- `groupElements(group)` returns canonical cycle objects in BSGS order, with the identity at index 0.
- The group order must not exceed 100,000; larger groups throw `RangeError` instead of allocating the full list.
- A symbolic group without generators cannot be enumerated.

## Examples

### Basic Examples

```ts
groupElements(symmetricGroup(3)).length; // => 6
groupElements(alternatingGroup(4)).length; // => 12
```

### Scope

```ts
groupElements(symmetricGroup(3))[0].cycles; // => []
```

## See Also

[`groupOrder`](groupOrder.md) for the count without enumeration and [`groupElementPosition`](groupElementPosition.md) for locating one element.
