# juliaSetPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
juliaSetPoints(c: OdeComplexInput, options: JuliaPointsOptions = {}): Array<[number, number]> | Complex[]
```

**See Also:** [`dFixedPoints`](../d/dFixedPoints.md) · [`dStabilityConditions`](../d/dStabilityConditions.md) · [`finiteTimeLyapunovExponent`](../f-1/finiteTimeLyapunovExponent.md) · [`fixedPointList`](../f-1/fixedPointList.md) · [`juliaSetBoettcher`](juliaSetBoettcher.md) · [`juliaSetIterationCount`](juliaSetIterationCount.md) · [`mandelbrotSetBoettcher`](../m/mandelbrotSetBoettcher.md) · [`mandelbrotSetDistance`](../m/mandelbrotSetDistance.md)
<!-- END GENERATED -->

Boundary sample points of a Julia set by inverse iteration.

## Details

- `juliaSetPoints(c, options?)` generates points on the boundary of the Julia set of `z -> z^2 + c` with the inverse iteration method, drawing preimages from the fixed points of the inverse map.
- The run is deterministic (seeded xorshift); `options.numPoints`, `options.burnIn`, `options.seed` and `options.format` (`'pairs'` default, or `'complex'`) shape the output.
- The result is an array of `[re, im]` pairs, one per requested boundary point.

## Examples

### Basic Examples

Three boundary points of the set of `c = -0.8 + 0.156 i`:

```ts
juliaSetPoints(new Complex(-0.8, 0.156), { numPoints: 3 }).length; // => 3
```

## See Also

[`juliaSetIterationCount`](juliaSetIterationCount.md) probes interior points, and [`mandelbrotSetMemberQ`](../m/mandelbrotSetMemberQ.md) filters the parameter plane.
