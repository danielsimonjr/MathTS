# ParametricNDSolveValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/parametric-nd-solve-value.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/parametric-nd-solve-value.ts)

**Surfaces:** functions export

**Usage**

```ts
ParametricNDSolveValue(equations: string | readonly string[], expr: string, range: ParameterRange | readonly ParameterRange[], parameters: string | readonly string[], options?: NDSolveOptions): ParametricSolutionValue<ParametricValue>
ParametricNDSolveValue(equations: string | readonly string[], expr: readonly string[], range: ParameterRange, parameters: string | readonly string[], options?: NDSolveOptions): ParametricSolutionValue<ParametricValue[]>
ParametricNDSolveValue(equations: string | readonly string[], expr: string | readonly string[], range: ParameterRange | readonly ParameterRange[], parameters: string | readonly string[], options: NDSolveOptions = {}): ParametricSolutionValue<ParametricValue |...
```

<!-- END GENERATED -->

Numerical solutions with parameters, as functions of the parameters.

## Details

- `ParametricNDSolveValue(equations, expr, range, parameters, options?)` returns a function of the parameter values that gives the requested expression, exactly as `NDSolveValue` returns it for fixed values.
- `expr` is what to return per set of parameters: `'y'` or `'y(x)'`; the result per parameter set is the requested value itself (a function when `expr` names the solution).
- The range, conditions and options follow `NDSolveValue`; an end of the range can hold a parameter.
- It integrates once per new set of values and keeps the last results in a cache.
- Throws a RangeError when a symbol is neither a function nor a parameter, or the integration fails.

## Examples

### Basic Examples

```ts
ParametricNDSolveValue("y' = -a*y, y(0) = 1", 'y', ['t', 0, 1], ['a'])(2)(1); // => 0.1353352832382299
```

## See Also

[`ParametricNDSolve`](ParametricNDSolve.md), [`NDSolveValue`](../n-o/NDSolveValue.md), [`NDSolve`](../n-o/NDSolve.md).
