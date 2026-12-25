# AsymptoticDSolveValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/series-dsolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/series-dsolve.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticDSolveValue(equations: string | readonly string[], functions: string, range: readonly [string, number | string, number]): string
AsymptoticDSolveValue(equations: string | readonly string[], functions: readonly string[], range: readonly [string, number | string, number]): string[]
AsymptoticDSolveValue(equations: string | readonly string[], functions: string | readonly string[], range: readonly [string, number | string, number]): string | string[]
```

<!-- END GENERATED -->

Series solutions of ordinary differential equations.

## Details

- `AsymptoticDSolveValue(equations, functions, [variable, x0, n])` returns the Taylor polynomial of the solution at an ordinary point; nonlinear equations and systems are supported.
- For a system or a list of functions the result is a matching list of strings; the constants `C1, C2, ...` are the values of `y, y', ...` at the point.
- At a regular singular point of a linear equation the result is the sum of Frobenius series with their logarithms; at `x0 = Infinity` the series is in powers of `1/x`.
- `n` must be an integer from 0 to 200.
- Throws a RangeError at an irregular singular point (such as `x^2*y' = y` at 0), when a singular point needs one linear equation, or when no solution at the singular point meets the conditions.

## Examples

### Basic Examples

```ts
AsymptoticDSolveValue("y' = y", 'y', ['x', 0, 3]); // => 'C1*(x^3/6 + x^2/2 + x + 1)'
```

### Possible Issues

An irregular singular point has no series: `AsymptoticDSolveValue("x^2*y' = y", 'y', ['x', 0, 3])` throws a RangeError.

### See Also

[`DSolve`](../d-1/DSolve.md) solves ODEs exactly, [`Series`](../s-1/Series.md) expands an expression in powers, and [`NDSolve`](../n-o/NDSolve.md) solves ODEs numerically.
