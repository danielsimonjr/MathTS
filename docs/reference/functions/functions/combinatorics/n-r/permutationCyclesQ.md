# permutationCyclesQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutation-tools.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationCyclesQ(expr: unknown): expr is CyclesObject
```

**See Also:** [`permutationGroup`](permutationGroup.md) · [`permutationLength`](permutationLength.md) · [`permutationList`](permutationList.md) · [`permutationListQ`](permutationListQ.md) · [`permutationMax`](permutationMax.md) · [`permutationMin`](permutationMin.md) · [`permutationOrder`](permutationOrder.md) · [`permutationPower`](permutationPower.md)
<!-- END GENERATED -->

Test whether a value is a valid disjoint-cycle permutation object.

## Details

- `permutationCyclesQ(expr)` is true for a `CyclesObject` whose cycles are disjoint arrays of non-negative integers.
- A repeated point, a non-integer, or a plain array gives false.

## Examples

### Basic Examples

```ts
permutationCyclesQ(cycles([[0, 3], [1]])); // => true
permutationCyclesQ([0, 1, 2]); // => false
```

### Scope

```ts
permutationCyclesQ(cycles([])); // => true
permutationCyclesQ(null); // => false
```

## See Also

[`cycles`](../c-e/cycles.md) for constructing a valid object and [`permutationListQ`](permutationListQ.md) for list-form validation.
