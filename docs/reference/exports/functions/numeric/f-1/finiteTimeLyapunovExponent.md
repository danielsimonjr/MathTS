# finiteTimeLyapunovExponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
finiteTimeLyapunovExponent(map: (x: number) => number, derivative: (x: number) => number, initial: number, steps: number, burnIn = 0): number
```

**See Also:** [`dFixedPoints`](../d/dFixedPoints.md) · [`dStabilityConditions`](../d/dStabilityConditions.md) · [`fixedPointList`](fixedPointList.md) · [`juliaSetBoettcher`](../j-k/juliaSetBoettcher.md) · [`juliaSetIterationCount`](../j-k/juliaSetIterationCount.md) · [`juliaSetPoints`](../j-k/juliaSetPoints.md) · [`mandelbrotSetBoettcher`](../m/mandelbrotSetBoettcher.md) · [`mandelbrotSetDistance`](../m/mandelbrotSetDistance.md)
<!-- END GENERATED -->

Estimate the Lyapunov exponent along a one-dimensional discrete orbit.

## Details

Supply a map, its derivative and a starting value. After the optional burn-in, the estimate averages the natural logarithm of the absolute derivative along the orbit.

## Examples

### Basic Examples

```ts
finiteTimeLyapunovExponent(
  (x) => 2 * x,
  () => 2,
  0,
  10
); // => 0.6931471805599453
```

## See Also

[`dFixedPoints`](../d/dFixedPoints.md) finds states that stay fixed under a discrete map.
