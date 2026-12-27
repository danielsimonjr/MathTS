# booleanTable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
booleanTable(expr: BooleanExprInput, vars?: readonly string[], options?: BooleanTableOptions): boolean[]
```

**See Also:** [`booleanConsecutiveFunction`](booleanConsecutiveFunction.md) · [`booleanConvert`](booleanConvert.md) · [`booleanCountingFunction`](booleanCountingFunction.md) · [`booleanFunction`](booleanFunction.md) · [`booleanMaxterms`](booleanMaxterms.md) · [`booleanMinimize`](booleanMinimize.md) · [`booleanMinterms`](booleanMinterms.md) · [`booleanVariables`](booleanVariables.md)
<!-- END GENERATED -->

Compute the truth table of a Boolean expression.

## Details

- `booleanTable(expr, vars)` returns one Boolean per assignment, in Wolfram order by default: `(true, ..., true)` first.
- `{ order: 'ascending' }` puts `(false, ..., false)` first; explicit `vars` fixes the variable order.
- The input can be a string, an expression node, a `BooleanFunctionObject`, a Boolean constant, or a callback.

## Examples

### Basic Examples

```ts
booleanTable('a && b', ['a', 'b']); // => [true, false, false, false]
booleanTable('a && b', ['a', 'b'], { order: 'ascending' }); // => [false, false, false, true]
```

### Scope

```ts
booleanTable('a || b', ['a', 'b'], { order: 'ascending' }); // => [false, true, true, true]
```

## See Also

[`booleanVariables`](booleanVariables.md) for the variable order and [`satisfiabilityInstances`](../s-u/satisfiabilityInstances.md) for the rows that are true.
