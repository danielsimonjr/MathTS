# linearInterp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
linearInterp(coordinates: ScientificVector, values: ScientificVector, x: number): number
linearInterp(coordinates: NumericOrUnitVector, values: readonly UnitInstance[], x: NumericOrUnit): UnitInstance
linearInterp(coordinates: NumericOrUnitVector, values: NumericOrUnitVector, x: NumericOrUnit): NumericOrUnit
```

**See Also:** [`chebyshevFit`](../c-2/chebyshevFit.md) · [`cubicSpline`](../c-4/cubicSpline.md) · [`hermiteInterp`](../h-2/hermiteInterp.md) · [`lagrangeInterp`](../l-1/lagrangeInterp.md) · [`legendreFit`](../l-2/legendreFit.md) · [`newtonInterp`](../n-1/newtonInterp.md) · [`pchipInterp`](../p-1/pchipInterp.md) · [`polyFit`](../p-2/polyFit.md)
<!-- END GENERATED -->

Linear interpolation between data points, at a point or uniformly over a grid.

## Details

- `xs`, `ys` — Sample abscissae and values; Units supported.
- `x` — Evaluation point; outside the data the result extrapolates linearly.

## Examples

### Basic Examples

```ts
linearInterp([0, 1], [0, 1], 0.5); // => 0.5
linearInterp([0, 1, 2], [0, 1, 4], 1.5); // => 2.5
```

## See Also

[`cubicSpline`](../c-4/cubicSpline.md) smooths instead, [`lagrangeInterp`](../l-1/lagrangeInterp.md) fits a polynomial.
