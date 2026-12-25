# ParametricNDSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/ndsolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/ndsolve.ts)

**Surfaces:** functions export

**Usage**

```ts
ParametricNDSolve(equations: string | readonly string[], functions: string | readonly string[], range: readonly [string, number | string, number | string], parameters: string | readonly string[], options: NDSolveOptions = {}): ParametricSolution
```

**See Also:** [`NDSolve`](../n-o/NDSolve.md)
<!-- END GENERATED -->

Numerical solutions of equations with parameters.

## Details

- `ParametricNDSolve(equations, functions, range, parameters, options?)` returns a function of the parameter values that gives the `NDSolve` result: one callable solution function per unknown.
- Equations and conditions can hold the parameters; every other symbol must be a parameter too.
- It integrates once per new set of values and keeps the last 32 results in a cache.
- Options follow `NDSolve`.

## Examples

### Basic Examples

```ts
ParametricNDSolve(["y' = -a*y", 'y(0) = 1'], 'y', ['t', 0, 2], ['a'])(3).y(1); // => 0.0497870683688623
```

## See Also

[`ParametricNDSolveValue`](ParametricNDSolveValue.md), [`NDSolve`](../n-o/NDSolve.md), [`NDSolveValue`](../n-o/NDSolveValue.md).
