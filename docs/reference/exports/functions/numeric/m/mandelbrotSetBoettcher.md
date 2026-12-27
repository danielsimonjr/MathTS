# mandelbrotSetBoettcher

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
mandelbrotSetBoettcher(c: OdeComplexInput, maxIter = 200): Complex
```

**See Also:** [`dFixedPoints`](../d/dFixedPoints.md) · [`dStabilityConditions`](../d/dStabilityConditions.md) · [`finiteTimeLyapunovExponent`](../f-1/finiteTimeLyapunovExponent.md) · [`fixedPointList`](../f-1/fixedPointList.md) · [`juliaSetBoettcher`](../j-k/juliaSetBoettcher.md) · [`juliaSetIterationCount`](../j-k/juliaSetIterationCount.md) · [`juliaSetPoints`](../j-k/juliaSetPoints.md) · [`mandelbrotSetDistance`](mandelbrotSetDistance.md)
<!-- END GENERATED -->

Boettcher coordinate of a point outside the Mandelbrot set.

## Details

- `mandelbrotSetBoettcher(c, maxIter?)` evaluates `Phi_M(c) = Phi_c(c)` — the uniformizing map of the exterior of the Mandelbrot set to the exterior of the unit disk — through the Julia-Boettcher product at `z = c`.
- A point inside the set (or a non-finite input) answers `Complex(NaN, NaN)`; `maxIter` (default `200`) caps the product.

## Examples

### Basic Examples

Far outside the cardiod the coordinate tracks the point:

```ts
mandelbrotSetBoettcher(new Complex(3, 0)).re; // => 3.4820649692451933
```

## See Also

[`juliaSetBoettcher`](../j-k/juliaSetBoettcher.md) maps the orbit plane, and [`mandelbrotSetDistance`](mandelbrotSetDistance.md) reads the geometric distance instead.
