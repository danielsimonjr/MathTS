# mandelbrotSetMemberQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
mandelbrotSetMemberQ(c: OdeComplexInput, maxIter = 1000): boolean
```

**See Also:** [`dFixedPoints`](../d/dFixedPoints.md) · [`dStabilityConditions`](../d/dStabilityConditions.md) · [`finiteTimeLyapunovExponent`](../f-1/finiteTimeLyapunovExponent.md) · [`fixedPointList`](../f-1/fixedPointList.md) · [`juliaSetBoettcher`](../j-k/juliaSetBoettcher.md) · [`juliaSetIterationCount`](../j-k/juliaSetIterationCount.md) · [`juliaSetPoints`](../j-k/juliaSetPoints.md) · [`mandelbrotSetBoettcher`](mandelbrotSetBoettcher.md)
<!-- END GENERATED -->

Membership in the Mandelbrot set.

## Details

- `mandelbrotSetMemberQ(c, maxIter?)` reports whether the orbit of `0` under `z <- z^2 + c` stays bounded: exact analytic checks cover the main cardioid and period-2 bulb, then Brent cycle detection backs the remaining iteration with cycle awareness.
- Non-finite inputs answer `false`; the cap `maxIter` (default `1000`) bounds the loop.

## Examples

### Basic Examples

The classic cardioid interior point:

```ts
mandelbrotSetMemberQ(new Complex(-0.7, 0.2)); // => true
```

## See Also

[`mandelbrotSetIterationCount`](mandelbrotSetIterationCount.md) answers in steps, and [`mandelbrotSetDistance`](mandelbrotSetDistance.md) measures how far outside.
