# satisfiabilityCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-satisfiability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-satisfiability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
satisfiabilityCount(expr: BooleanExprInput, vars?: readonly string[]): number
```

**See Also:** [`majority`](../h-m/majority.md) · [`satisfiabilityInstances`](satisfiabilityInstances.md) · [`unateQ`](unateQ.md)
<!-- END GENERATED -->

Count the truth assignments that satisfy a Boolean expression.

## Details

- `satisfiabilityCount(expr)` returns the number of satisfying assignments in `[0, 2^n]`.
- The optional `vars` list adds variables; a variable that `expr` does not use doubles the count.
- The result fits in a number because the variable count is capped at 20.

## Examples

### Basic Examples

```ts
satisfiabilityCount('a | b'); // => 3
satisfiabilityCount(booleanFunction(30, 3)); // => 4
```

### Scope

```ts
satisfiabilityCount('a & b', ['a', 'b', 'unused']); // => 2
satisfiabilityCount(true); // => 1
```

## See Also

[`satisfiabilityInstances`](satisfiabilityInstances.md) for the assignments themselves and [`satisfiableQ`](satisfiableQ.md) for a Boolean answer.
