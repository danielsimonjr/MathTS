# groupGenerators

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupGenerators(group: GroupInput): CyclesObject[]
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Return the canonical generating permutations of a group.

## Details

- `groupGenerators(group)` returns a defensive array of canonical `CyclesObject` generators.
- The order of the generators matches the indices used by `groupElementFromWord` and `groupElementToWord`.

## Examples

### Basic Examples

```ts
groupGenerators(dihedralGroup(4)).length; // => 2
groupGenerators(cyclicGroup(4))[0].cycles; // => [[0, 1, 2, 3]]
```

### Scope

```ts
groupGenerators(symmetricGroup(3)).length; // => 2
```

## See Also

[`groupElementFromWord`](groupElementFromWord.md) and [`groupElementToWord`](groupElementToWord.md) for words in these generators.
