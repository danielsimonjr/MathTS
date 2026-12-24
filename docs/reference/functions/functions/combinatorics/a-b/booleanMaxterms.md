# booleanMaxterms

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
booleanMaxterms(indices: readonly (number | readonly (0 | 1 | boolean)[])[], vars: readonly string[]): BooleanExprNode
```

**See Also:** [`booleanConsecutiveFunction`](booleanConsecutiveFunction.md) · [`booleanConvert`](booleanConvert.md) · [`booleanCountingFunction`](booleanCountingFunction.md) · [`booleanFunction`](booleanFunction.md) · [`booleanMinimize`](booleanMinimize.md) · [`booleanMinterms`](booleanMinterms.md) · [`booleanTable`](booleanTable.md) · [`booleanVariables`](booleanVariables.md)
<!-- END GENERATED -->

Build a canonical conjunctive normal form from maxterm indices.

## Details

- `booleanMaxterms(indices, vars)` returns the conjunction of the clauses that are false exactly on the selected assignments.
- Each index is between 0 and `2^n - 1`; an index can also be given as a bit vector of length `n`.
- An empty index list returns the constant true expression; duplicate indices are merged.

## Examples

### Basic Examples

```ts
booleanTable(booleanMaxterms([0], ['a', 'b']), ['a', 'b'], { order: 'ascending' }); // => [false, true, true, true]
booleanTable(booleanMaxterms([3], ['a', 'b']), ['a', 'b'], { order: 'ascending' }); // => [true, true, true, false]
```

### Scope

```ts
booleanTable(booleanMaxterms([], ['a', 'b']), ['a', 'b']); // => [true, true, true, true]
```

## See Also

[`booleanMinterms`](booleanMinterms.md) for the DNF counterpart, [`booleanConvert`](booleanConvert.md) for other normal forms, and [`booleanTable`](booleanTable.md) for checking the result.
