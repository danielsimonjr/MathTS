# groupElementPosition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupElementPosition(group: GroupInput, perm: PermutationInput): bigint
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementQ`](groupElementQ.md)
<!-- END GENERATED -->

Find the canonical index of a group element without enumerating the group.

## Details

- `groupElementPosition(group, perm)` returns the 0-based index in the ordering used by `groupElements`.
- It sifts the permutation through the stabilizer chain and computes a mixed-radix rank as a bigint.
- A permutation outside the group throws `RangeError`.

## Examples

### Basic Examples

```ts
groupElementPosition(alternatingGroup(4), groupElements(alternatingGroup(4))[3]); // => 3n
groupElementPosition(alternatingGroup(4), cycles([])); // => 0n
```

### Scope

```ts
groupElementPosition(alternatingGroup(4), groupElements(alternatingGroup(4))[11]); // => 11n
```

## See Also

[`groupElements`](groupElements.md) for the enumeration order and [`groupElementQ`](groupElementQ.md) for membership testing.
