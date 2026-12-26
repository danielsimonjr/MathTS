# mandelbrotSetIterationCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
mandelbrotSetIterationCount(c: OdeComplexInput, maxIter = 1000): number
```

**See Also:** [`dFixedPoints`](../d/dFixedPoints.md) · [`dStabilityConditions`](../d/dStabilityConditions.md) · [`finiteTimeLyapunovExponent`](../f-1/finiteTimeLyapunovExponent.md) · [`fixedPointList`](../f-1/fixedPointList.md) · [`juliaSetBoettcher`](../j-k/juliaSetBoettcher.md) · [`juliaSetIterationCount`](../j-k/juliaSetIterationCount.md) · [`juliaSetPoints`](../j-k/juliaSetPoints.md) · [`mandelbrotSetBoettcher`](mandelbrotSetBoettcher.md)
<!-- END GENERATED -->

Escape-time iteration count in the Mandelbrot parameter plane.

## Details

- `mandelbrotSetIterationCount(c, maxIter?)` iterates `z <- z^2 + c` from `z = 0` and returns the first step where `|z|` passes the escape radius (default `max(2, |c|)`); a point still bounded answers `maxIter` (default `1000`).
- A non-finite input returns `NaN`.

## Examples

### Basic Examples

`0.3 + 0.5 i` stays bounded under the default cap:

```ts
mandelbrotSetIterationCount(new Complex(0.3, 0.5)); // => 1000
```

## See Also

[`juliaSetIterationCount`](../j-k/juliaSetIterationCount.md) iterates the orbit plane instead of the parameter, and [`mandelbrotSetMemberQ`](mandelbrotSetMemberQ.md) reduces the answer to membership.
