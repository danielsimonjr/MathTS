# groupElementQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupElementQ(group: GroupInput, perm: PermutationInput): boolean
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Test whether a permutation belongs to a group.

## Details

- `groupElementQ(group, perm)` sifts the permutation through the Schreier–Sims chain and returns true when the residue is the identity.
- It accepts a permutation array or a `CyclesObject`.

## Examples

### Basic Examples

```ts
groupElementQ(alternatingGroup(4), cycles([[0, 1, 2]])); // => true
groupElementQ(alternatingGroup(4), cycles([[0, 1]])); // => false
```

### Scope

```ts
groupElementQ(alternatingGroup(4), cycles([])); // => true
```

## See Also

[`groupElements`](groupElements.md) for the full list and [`groupElementPosition`](groupElementPosition.md) for the index of a member.
