# cycleIndexPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/counting-structures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/counting-structures.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cycleIndexPolynomial(group: GroupInput, vars?: readonly string[]): CycleIndexPolynomialResult
```

**See Also:** [`bellY`](../a-b/bellY.md) · [`deBruijnSequence`](deBruijnSequence.md) · [`finiteAbelianGroupCount`](../f-g/finiteAbelianGroupCount.md) · [`finiteGroupCount`](../f-g/finiteGroupCount.md) · [`groupings`](../f-g/groupings.md) · [`karyTree`](../h-m/karyTree.md)
<!-- END GENERATED -->

Compute the Pólya cycle index polynomial of a permutation group.

## Details

- `cycleIndexPolynomial(group)` returns the cycle index `Z(G; x1, ...)` with `.evaluate()`, `.polyaCount()`, and a canonical `.expression`.
- It uses closed-form divisor formulas for cyclic and dihedral groups and exact BSGS enumeration for other permutation groups.
- `.polyaCount(k)` counts distinct `k`-colorings under the group action as an exact bigint.

## Examples

### Basic Examples

```ts
cycleIndexPolynomial(cyclicGroup(4)).polyaCount(2); // => 6n
cycleIndexPolynomial(cyclicGroup(4)).groupOrder; // => 4n
```

### Scope

```ts
cycleIndexPolynomial(dihedralGroup(4)).polyaCount(2); // => 6n
cycleIndexPolynomial(cyclicGroup(3)).degree; // => 3
```

## See Also

[`groupOrder`](../f-g/groupOrder.md) and [`groupElements`](../f-g/groupElements.md) for the group behind the index, and [`cyclicGroup`](cyclicGroup.md) and [`dihedralGroup`](dihedralGroup.md) for the built-in groups.
