# NDSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/ndsolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/ndsolve.ts)

**Surfaces:** functions export

**Usage**

```ts
NDSolve(equations: string | readonly string[], functions: string | readonly string[], range: readonly [string, number | string, number | string], options: NDSolveOptions = {}): NDSolveResult
```

**See Also:** [`ParametricNDSolve`](../p-q/ParametricNDSolve.md)
<!-- END GENERATED -->

Numerical solutions of ordinary equations, as callable functions.

## Details

- `NDSolve(equations, functions, [variable, low, high], options?)` returns one callable solution function per unknown, each with `derivative(x, order?)`, and the known `domain`.
- Equations and conditions are text: `y' = -2*y`, `y(0) = 1`; systems of any order are allowed, and the equations must give one value for the highest derivatives.
- Conditions at more than one point make a boundary value problem, solved by shooting.
- `options` carries the tolerances (`rtol: 1e-10`, `atol: 1e-12`) and the method.
- Throws a RangeError when the conditions do not fit the order, a symbol has no value, or the integration cannot reach the end of the range.

## Examples

### Basic Examples

```ts
NDSolve(["y'' = -y", 'y(0) = 0', "y'(0) = 1"], 'y', ['x', 0, 10]).y(2); // => 0.9092974267401672
NDSolve(["y'' = -y", 'y(0) = 0', "y'(0) = 1"], 'y', ['x', 0, 10]).y.derivative(2); // => -0.41614683651189066
```

## See Also

[`NDSolveValue`](NDSolveValue.md), [`DSolve`](../d-1/DSolve.md), [`ParametricNDSolve`](../p-q/ParametricNDSolve.md).
