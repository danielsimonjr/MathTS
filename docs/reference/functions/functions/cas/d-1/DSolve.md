# DSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/dsolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/dsolve.ts)

**Surfaces:** functions export

**Usage**

```ts
DSolve(equations: string | readonly string[], functions: string | readonly string[], variable: string): DSolveResult
```

<!-- END GENERATED -->

Exact solutions of ordinary differential equations and systems.

## Details

- `DSolve(equations, functions, variable)` returns a record whose `solutions` list holds one record of the unknown functions per solution, with integration constants `C1, C2, ...`.
- Methods: linear equations with constant coefficients of any order (roots with a radical form), first-order linear, separable, Bernoulli, homogeneous and exact equations (also with an integrating factor of one variable), `y' = F(a*x + b*y)`, Cauchy-Euler, Bessel and Airy equations, second-order linear with one simple known solution, equations without `y` or without `x`, and linear systems with constant coefficients or solvable one function at a time.
- Derivatives are `y'`, `y''`, `y'(x)`, `diff(y, x)` or `diff(y(x), x, 2)`; conditions are `y(0) = 1`, `y'(0) = 2`; other symbols are parameters.
- Every explicit solution is put back into the equation before it is returned.
- Throws a RangeError when no method applies, or an integral has no closed form here.

## Examples

### Basic Examples

```ts
DSolve("y'' + y = 0", 'y', 'x').solutions; // => [{ y: 'C1*cos(x) + C2*sin(x)' }]
DSolve(["y' = 2*x*y", 'y(0) = 3'], 'y', 'x').solutions; // => [{ y: '3*exp(x^2)' }]
```

## See Also

[`DSolveValue`](DSolveValue.md), [`AsymptoticDSolveValue`](../a-1/AsymptoticDSolveValue.md), [`NDSolve`](../n-o/NDSolve.md), [`ParametricNDSolve`](../p-q/ParametricNDSolve.md).
