# groupElementToWord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupElementToWord(group: GroupInput, perm: PermutationInput): number[]
```

**See Also:** [`abelianGroup`](../a-b/abelianGroup.md) · [`alternatingGroup`](../a-b/alternatingGroup.md) · [`cyclicGroup`](../c-e/cyclicGroup.md) · [`dihedralGroup`](../c-e/dihedralGroup.md) · [`groupActionBase`](groupActionBase.md) · [`groupCentralizer`](groupCentralizer.md) · [`groupElementFromWord`](groupElementFromWord.md) · [`groupElementPosition`](groupElementPosition.md)
<!-- END GENERATED -->

Express a group element as a signed generator word.

## Details

- `groupElementToWord(group, perm)` returns signed 1-based generator indices whose product is `perm`.
- It uses bidirectional breadth-first search for a shortest word on moderate groups and Schreier–Sims factorization as a fallback.
- A permutation outside the group throws `RangeError`.

## Examples

### Basic Examples

```ts
groupElementToWord(symmetricGroup(3), cycles([[0, 1]])); // => [1]
const group = symmetricGroup(3);
const word = groupElementToWord(group, cycles([[0, 1, 2]]));
groupElementFromWord(group, word).cycles; // => [[0, 1, 2]]
```

### Scope

```ts
groupElementToWord(dihedralGroup(4), cycles([])); // => []
```

## See Also

[`groupElementFromWord`](groupElementFromWord.md) for the inverse operation and [`groupGenerators`](groupGenerators.md) for the generator order.
