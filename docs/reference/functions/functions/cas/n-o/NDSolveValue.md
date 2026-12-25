# NDSolveValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/nd-solve-value.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/nd-solve-value.ts)

**Surfaces:** functions export

**Usage**

```ts
NDSolveValue(equations: string | readonly string[], expr: string, range: ParameterRange, options?: NDSolveOptions): InterpolatedSolution
NDSolveValue(equations: string | readonly string[], expr: readonly string[], range: ParameterRange, options?: NDSolveOptions): InterpolatedSolution[]
NDSolveValue(equations: string | readonly string[], expr: string, range: readonly ParameterRange[], options?: NDSolveOptions): InterpolatedField
NDSolveValue(equations: string | readonly string[], expr: string | readonly string[], range: ParameterRange | readonly ParameterRange[], options: NDSolveOptions = {}): InterpolatedSolution | InterpolatedSolution[] | InterpolatedField
```

<!-- END GENERATED -->

Numerical solutions of ordinary and evolution equations, as functions.

## Details

- `NDSolveValue(equations, expr, range, options?)` solves numerically and returns the expression as a callable function of `x` (or of `x` and `t` for an evolution equation), with `derivative(x, order?)`, `domain`, `grid` and `values`.
- Ordinary equations: any order and systems, with initial values at one point or boundary values at both ends of the range.
- Evolution equations: one partial equation of the first or second order in `t` with one space variable; the range then holds two ranges, and an end without a condition has a zero space derivative.
- `expr` is what to return: `'y'`, `'y(x)'`, or an expression such as `"y(x)^2 + y'(x)^2"`; a list gives a list.
- `options` carries `rtol` and `atol` (default `1e-10` and `1e-12`).
- Throws a RangeError when the equations and conditions do not match, the range is not two different finite numbers, or the integration fails.

## Examples

### Basic Examples

```ts
NDSolveValue("y' = -2*y, y(0) = 1", 'y', ['x', 0, 1])(1); // => 0.1353352832382299
```

## See Also

[`NDSolve`](NDSolve.md), [`DSolveValue`](../d-1/DSolveValue.md), [`ParametricNDSolveValue`](../p-q/ParametricNDSolveValue.md).
