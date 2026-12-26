# mandelbrotSetDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
mandelbrotSetDistance(c: OdeComplexInput, maxIter = 1000): number
```

**See Also:** [`dFixedPoints`](../d/dFixedPoints.md) · [`dStabilityConditions`](../d/dStabilityConditions.md) · [`finiteTimeLyapunovExponent`](../f-1/finiteTimeLyapunovExponent.md) · [`fixedPointList`](../f-1/fixedPointList.md) · [`juliaSetBoettcher`](../j-k/juliaSetBoettcher.md) · [`juliaSetIterationCount`](../j-k/juliaSetIterationCount.md) · [`juliaSetPoints`](../j-k/juliaSetPoints.md) · [`mandelbrotSetBoettcher`](mandelbrotSetBoettcher.md)
<!-- END GENERATED -->

Distance estimate to the Mandelbrot set.

## Details

- `mandelbrotSetDistance(c, maxIter?)` returns the standard distance estimate `(r / |dz|) * ln(r)` from the final escape radius of the orbit `z <- z^2 + c` and its derivative `dz <- 2 z dz + 1`; a bounded orbit (inside the set) answers `0`.
- The estimate is exact in the limit of small distance, and the unit of the value is the parameter plane's.

## Examples

### Basic Examples

A point just outside the period-2 bulb:

```ts
mandelbrotSetDistance(new Complex(-0.7, 0.5)); // => 0.022175638321610267
```

## See Also

[`mandelbrotSetMemberQ`](mandelbrotSetMemberQ.md) tests inside/outside, and [`mandelbrotSetIterationCount`](mandelbrotSetIterationCount.md) counts the escape time.
