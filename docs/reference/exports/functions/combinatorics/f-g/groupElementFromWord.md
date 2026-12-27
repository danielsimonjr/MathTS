# groupElementFromWord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupElementFromWord(group: GroupInput, word: readonly number[]): CyclesObject
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementPosition`](groupElementPosition.md) · [`groupElementQ`](groupElementQ.md)
<!-- END GENERATED -->

Build a group element from a signed generator word.

## Details

- `groupElementFromWord(group, word)` multiplies the generators named by the entries: positive `k` uses generator `k-1` and negative `-k` uses its inverse.
- The empty word gives the identity; an index of 0 or an out-of-range index throws `RangeError`.

## Examples

### Basic Examples

```ts
groupElementFromWord(dihedralGroup(4), []).cycles; // => []
groupElementFromWord(dihedralGroup(4), [1]).cycles; // => [[0, 1, 2, 3]]
```

### Scope

```ts
groupElementFromWord(dihedralGroup(4), [-1]).cycles; // => [[0, 3, 2, 1]]
```

## See Also

[`groupElementToWord`](groupElementToWord.md) for the inverse operation and [`groupGenerators`](groupGenerators.md) for the generator order.
