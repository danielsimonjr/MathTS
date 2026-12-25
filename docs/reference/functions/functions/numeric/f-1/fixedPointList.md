# fixedPointList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
fixedPointList<T>(f: (x: T) => T, x0: T, maxIter = 1000, options: FixedPointListOptions<T> = {}): T[]
```

**See Also:** [`dFixedPoints`](../d/dFixedPoints.md) · [`dStabilityConditions`](../d/dStabilityConditions.md) · [`juliaSetBoettcher`](../j-k/juliaSetBoettcher.md) · [`juliaSetIterationCount`](../j-k/juliaSetIterationCount.md) · [`juliaSetPoints`](../j-k/juliaSetPoints.md) · [`mandelbrotSetBoettcher`](../m/mandelbrotSetBoettcher.md) · [`mandelbrotSetDistance`](../m/mandelbrotSetDistance.md) · [`mandelbrotSetIterationCount`](../m/mandelbrotSetIterationCount.md)
<!-- END GENERATED -->

Full iterate trace of fixed-point iteration (Mathematica `FixedPointList`).

## Details

- `fixedPointList(f, x0, maxIter?, options?)` applies `f` repeatedly from `x0` and returns `[x0, f(x0), f(f(x0)), ...]` up to and including the first value that agrees with its predecessor — under `options.sameTest` or the numeric tolerance `tol`.
- `maxIter` (default `1000`) bounds the trace; a cycling map fills the list with the cycle, which makes the orbit visible.
- A converging run ends with the limit repeated twice.

## Examples

### Basic Examples

The orbit of `f(x) = 1 - x^2` from `1.1` cycles between `0` and `1`:

```ts
fixedPointList((x) => 1 - x * x, 1.1, 20).slice(-4); // => [0, 1, 0, 1]
```

### Properties & Relations

A contraction ends at the fixed point this trace reveals:

```ts
fixedPointList((x) => 0.5 * x, 1, 10).at(-1); // => 0.0009765625
```

## See Also

[`fixedPoint`](fixedPoint.md) returns only the limit, and [`dFixedPoints`](../d/dFixedPoints.md) finds the fixed points analytically.
