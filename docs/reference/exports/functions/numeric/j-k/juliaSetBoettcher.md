# juliaSetBoettcher

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
juliaSetBoettcher(c: OdeComplexInput, z: OdeComplexInput, maxIter = 200): Complex
```

**See Also:** [`dFixedPoints`](../d/dFixedPoints.md) · [`dStabilityConditions`](../d/dStabilityConditions.md) · [`finiteTimeLyapunovExponent`](../f-1/finiteTimeLyapunovExponent.md) · [`fixedPointList`](../f-1/fixedPointList.md) · [`juliaSetIterationCount`](juliaSetIterationCount.md) · [`juliaSetPoints`](juliaSetPoints.md) · [`mandelbrotSetBoettcher`](../m/mandelbrotSetBoettcher.md) · [`mandelbrotSetDistance`](../m/mandelbrotSetDistance.md)
<!-- END GENERATED -->

Boettcher coordinate of a point outside a Julia set.

## Details

- `juliaSetBoettcher(c, z)` evaluates the Boettcher coordinate `Phi_c(z)` — the conformal map of the basin of infinity normalized by `Phi_c(z) ~ z` as `|z| -> Infinity` — via the infinite product `z * prod (1 + c/z_n^2)^(1/2^(n+1))`, with `z_n` the orbit of `z` under `z -> z^2 + c`.
- A point inside the filled Julia set (which never escapes) returns `Complex(NaN, NaN)`; `opts.maxIter` (default `200`) caps the product.

## Examples

### Basic Examples

Far outside the set the coordinate approaches `z` itself:

```ts
juliaSetBoettcher(new Complex(-0.8, 0.156), new Complex(3, 0)).re; // => 2.8551301992419345
```

## See Also

[`juliaSetIterationCount`](juliaSetIterationCount.md) measures escape in iterations instead of continuous coordinates, and [`mandelbrotSetBoettcher`](../m/mandelbrotSetBoettcher.md) is the parameter-plane twin.
