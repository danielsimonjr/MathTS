# booleanVariables

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
booleanVariables(expr: BooleanExprInput): string[]
```

**See Also:** [`booleanConsecutiveFunction`](booleanConsecutiveFunction.md) · [`booleanConvert`](booleanConvert.md) · [`booleanCountingFunction`](booleanCountingFunction.md) · [`booleanFunction`](booleanFunction.md) · [`booleanMaxterms`](booleanMaxterms.md) · [`booleanMinimize`](booleanMinimize.md) · [`booleanMinterms`](booleanMinterms.md) · [`booleanTable`](booleanTable.md)
<!-- END GENERATED -->

List the distinct variable names of a Boolean expression.

## Details

- `booleanVariables(expr)` returns the sorted variable names that occur in `expr`.
- It accepts expression strings, expression nodes, a `BooleanFunctionObject`, a callback, or a Boolean constant.
- A Boolean constant gives `[]`; a Boolean function of arity `n` gives `x0` through `x(n-1)`.

## Examples

### Basic Examples

```ts
booleanVariables('a && (b || c)'); // => ["a", "b", "c"]
booleanVariables(true); // => []
```

### Scope

```ts
booleanVariables('x2 || x1'); // => ["x1", "x2"]
booleanVariables((a, b) => a && b); // => ["x0", "x1"]
```

## See Also

[`booleanTable`](booleanTable.md) for using the variable order and [`booleanFunction`](booleanFunction.md) for functions with default variable names.
