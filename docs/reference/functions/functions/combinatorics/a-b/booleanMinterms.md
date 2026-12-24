# booleanMinterms

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
booleanMinterms(indices: readonly (number | readonly (0 | 1 | boolean)[])[], vars: readonly string[]): BooleanExprNode
```

**See Also:** [`booleanConsecutiveFunction`](booleanConsecutiveFunction.md) · [`booleanConvert`](booleanConvert.md) · [`booleanCountingFunction`](booleanCountingFunction.md) · [`booleanFunction`](booleanFunction.md) · [`booleanMaxterms`](booleanMaxterms.md) · [`booleanMinimize`](booleanMinimize.md) · [`booleanTable`](booleanTable.md) · [`booleanVariables`](booleanVariables.md)
<!-- END GENERATED -->

Build a canonical disjunctive normal form from minterm indices.

## Details

- `booleanMinterms(indices, vars)` returns the disjunction of the conjunctions that are true exactly on the selected assignments.
- Minterm 0 is all variables false and minterm `2^n - 1` is all variables true; bit vectors are accepted too.
- An empty index list returns constant false; duplicate indices are merged.

## Examples

### Basic Examples

```ts
booleanTable(booleanMinterms([3], ['a', 'b']), ['a', 'b'], { order: 'ascending' }); // => [false, false, false, true]
booleanTable(booleanMinterms([0], ['a', 'b']), ['a', 'b'], { order: 'ascending' }); // => [true, false, false, false]
```

### Scope

```ts
booleanTable(booleanMinterms([], ['a', 'b']), ['a', 'b']); // => [false, false, false, false]
```

## See Also

[`booleanMaxterms`](booleanMaxterms.md) for the CNF counterpart, [`booleanConvert`](booleanConvert.md) for other forms, and [`booleanTable`](booleanTable.md) for evaluation.
