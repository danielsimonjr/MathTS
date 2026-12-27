# permutationReplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationReplace(expr: number, perm: PermutationInput): number
permutationReplace(expr: readonly number[], perm: PermutationInput): number[]
permutationReplace(expr: CyclesObject, perm: PermutationInput): CyclesObject
permutationReplace(expr: PointExpression, perm: PermutationInput): PointExpression
permutationReplace(expr: PointExpression | CyclesObject, perm: PermutationInput): PointExpression | CyclesObject
```

**See Also:** [`permutationCyclesQ`](permutationCyclesQ.md) · [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md)
<!-- END GENERATED -->

Replace each point of an expression by its image under a permutation.

## Details

- `permutationReplace(expr, perm)` replaces a point, nested array of points, or the points of a `CyclesObject`.
- Points beyond the range of `perm` stay fixed; on a cycle object the operation is conjugation by `perm`.

## Examples

### Basic Examples

```ts
permutationReplace([0, [1, 5]], [1, 2, 0]); // => [1, [2, 5]]
permutationReplace(0, [1, 2, 0]); // => 1
```

### Scope

```ts
permutationReplace(7, [1, 2, 0]); // => 7
permutationReplace(cycles([[0, 1]]), [1, 2, 0]).cycles; // => [[1, 2]]
```

## See Also

[`permuteList`](permuteList.md) for moving list elements rather than relabelling points, and [`permutationProduct`](permutationProduct.md) for composition.
