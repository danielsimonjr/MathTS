# collect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/expressions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
collect(expr: string, variable: string | readonly string[]): string
```

**See Also:** [`expand`](../e-1/expand.md) · [`variables`](../u-v/variables.md)
<!-- END GENERATED -->

Collect like terms of an expression with respect to one variable, several variables, or a symbolic subexpression.

## Details

- `expr` — Expression string.
- `variable` — Variable name, array of variable names, or a symbolic subexpression such as `'sin(x)'`.
- Terms are grouped by the power of the collected variable; the remaining factors become the coefficient of each power. Non-collected variables and calls free of the collected variable stay symbolic inside the coefficients.
- With an array of variables, terms are first grouped by the first variable, then the coefficient of each power is collected by the rest.
- A polynomial above the degree limit (1000) or with more than 10000 terms throws a `RangeError`.

## Examples

### Basic Examples

```ts
collect('a*sin(x) + b*sin(x)', 'sin(x)'); // => '(a + b)*sin(x)'
collect('x^2 + 2*x + x', 'x'); // => 'x^2 + 3*x'
collect('a*x^2 + b*x^2 + c*x', 'x'); // => '(a + b)*x^2 + c*x'
```

## See Also

[[`expand`](../e-1/expand.md)](../e-1/expand.md) distributes before collecting, and [`fullSimplify`](../f-2/fullSimplify.md) runs a full simplification pass.
