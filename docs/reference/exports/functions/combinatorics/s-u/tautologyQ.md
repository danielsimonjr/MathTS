# tautologyQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tautologyQ(expr: BooleanExprInput, vars?: readonly string[]): boolean
```

**See Also:** [`booleanConsecutiveFunction`](../a-b/booleanConsecutiveFunction.md) · [`booleanConvert`](../a-b/booleanConvert.md) · [`booleanCountingFunction`](../a-b/booleanCountingFunction.md) · [`booleanFunction`](../a-b/booleanFunction.md) · [`booleanMaxterms`](../a-b/booleanMaxterms.md) · [`booleanMinimize`](../a-b/booleanMinimize.md) · [`booleanMinterms`](../a-b/booleanMinterms.md) · [`booleanTable`](../a-b/booleanTable.md)
<!-- END GENERATED -->

Test whether a Boolean expression is true under every assignment.

## Details

- `tautologyQ(expr)` returns true when every truth assignment satisfies `expr`.
- The optional `vars` array fixes the variable list, so an unused variable still contributes both of its assignments.
- More than 20 variables throws `RangeError`.

## Examples

### Basic Examples

```ts
tautologyQ('a || !a'); // => true
tautologyQ('a && b'); // => false
```

### Scope

```ts
tautologyQ('a || !a', ['a', 'unused']); // => true
tautologyQ('a && !a'); // => false
```

## See Also

[`satisfiableQ`](satisfiableQ.md) for existence, [`satisfiabilityCount`](satisfiabilityCount.md) for the count, and [`unateQ`](unateQ.md) for monotonicity.
