# DSolveValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/dsolve-value.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/dsolve-value.ts)

**Surfaces:** functions export

**Usage**

```ts
DSolveValue(equations: string | readonly string[], expr: string, variable: string): string
```

<!-- END GENERATED -->

The value of a solution expression of an ODE.

## Details

- `DSolveValue(equations, expr, variable)` solves the equation and returns the expression `expr` such as `'y(x)'`, `"y'(x)"` or `'y(1)'` at the solution; when a nonlinear equation has more than one solution, the result is the first one.
- The equations can carry conditions, as a list or separated by commas: `"y'' + y = 0, y(0) = 1, y'(0) = 0"`.
- It solves linear equations with constant coefficients, Cauchy–Euler and linear first-order equations, second-order linear equations with an elementary, Bessel or Airy solution, separable, homogeneous, Bernoulli, Riccati and exact first-order equations, and second-order equations without `x` or without `y`; each solution is checked against the equation.
- Integration constants are `C1`, `C2`, ...
- Throws a RangeError when no rule gives a solution, or no solution satisfies the conditions.

## Examples

### Basic Examples

```ts
DSolveValue("y' = -2*y, y(0) = 1", 'y(x)', 'x'); // => 'exp(-2 * x)'
DSolveValue("y'' + y = 0", 'y(x)', 'x'); // => 'C1 * cos(x) + C2 * sin(x)'
```

## See Also

[`DSolve`](DSolve.md), [`AsymptoticDSolveValue`](../a-1/AsymptoticDSolveValue.md), [`NDSolveValue`](../n-o/NDSolveValue.md).
