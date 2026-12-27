# juliaSetIterationCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
juliaSetIterationCount(c: OdeComplexInput, z: OdeComplexInput, maxIter = 1000): number
```

**See Also:** [`dFixedPoints`](../d/dFixedPoints.md) · [`dStabilityConditions`](../d/dStabilityConditions.md) · [`finiteTimeLyapunovExponent`](../f-1/finiteTimeLyapunovExponent.md) · [`fixedPointList`](../f-1/fixedPointList.md) · [`juliaSetBoettcher`](juliaSetBoettcher.md) · [`juliaSetPoints`](juliaSetPoints.md) · [`mandelbrotSetBoettcher`](../m/mandelbrotSetBoettcher.md) · [`mandelbrotSetDistance`](../m/mandelbrotSetDistance.md)
<!-- END GENERATED -->

Escape-time iteration count for a Julia-set point.

## Details

- `juliaSetIterationCount(z, c, maxIter?)` iterates `z <- z^2 + c` from `z_0 = z` and returns the first count in `[0, maxIter]` where `|z|` exceeds the escape radius (default `max(2, |c|)`); a non-escaping point returns `maxIter` (default `1000`).
- Number or `Complex` inputs both work; a `NaN` anywhere answers `NaN`.

## Examples

### Basic Examples

Inside the set of `c = -0.8 + 0.156 i`, the point `0.3 + 0.5 i` resists escape:

```ts
juliaSetIterationCount(new Complex(-0.8, 0.156), new Complex(0.3, 0.5)); // => 7
```

## See Also

[`juliaSetPoints`](juliaSetPoints.md) samples the boundary itself, and [`mandelbrotSetIterationCount`](../m/mandelbrotSetIterationCount.md) iterates the parameter plane.
