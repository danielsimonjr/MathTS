# satisfiableQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
satisfiableQ(expr: BooleanExprInput, vars?: readonly string[]): boolean
```

**See Also:** [`booleanConsecutiveFunction`](../a-b/booleanConsecutiveFunction.md) · [`booleanConvert`](../a-b/booleanConvert.md) · [`booleanCountingFunction`](../a-b/booleanCountingFunction.md) · [`booleanFunction`](../a-b/booleanFunction.md) · [`booleanMaxterms`](../a-b/booleanMaxterms.md) · [`booleanMinimize`](../a-b/booleanMinimize.md) · [`booleanMinterms`](../a-b/booleanMinterms.md) · [`booleanTable`](../a-b/booleanTable.md)
<!-- END GENERATED -->

Test whether a Boolean expression has at least one satisfying assignment.

## Details

- `satisfiableQ(expr)` returns true when any truth assignment makes `expr` true and false for a contradiction.
- The optional `vars` array fixes the variable list; more than 20 variables throws `RangeError`.

## Examples

### Basic Examples

```ts
satisfiableQ('a && !a'); // => false
satisfiableQ('a || !a'); // => true
```

### Scope

```ts
satisfiableQ('a && b'); // => true
satisfiableQ('a && !a', ['a', 'b']); // => false
```

## See Also

[`tautologyQ`](tautologyQ.md) for the all-assignments test, [`satisfiabilityCount`](satisfiabilityCount.md) for the number of models, and [`satisfiabilityInstances`](satisfiabilityInstances.md) for example models.
