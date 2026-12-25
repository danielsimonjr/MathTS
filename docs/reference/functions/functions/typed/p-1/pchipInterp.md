# pchipInterp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pchipInterp(coordinates: ScientificVector, values: ScientificVector, x: number): number
pchipInterp(coordinates: NumericOrUnitVector, values: NumericOrUnitVector, x: NumericOrUnit): NumericOrUnit
```

**See Also:** [`chebyshevFit`](../c-2/chebyshevFit.md) · [`cubicSpline`](../c-4/cubicSpline.md) · [`hermiteInterp`](../h-2/hermiteInterp.md) · [`lagrangeInterp`](../l-1/lagrangeInterp.md) · [`legendreFit`](../l-2/legendreFit.md) · [`linearInterp`](../l-3/linearInterp.md) · [`newtonInterp`](../n-1/newtonInterp.md) · [`polyFit`](../p-2/polyFit.md)
<!-- END GENERATED -->

Shape-preserving piecewise cubic Hermite interpolating polynomial (PCHIP).

## Details

- `xs`, `ys` — Sample abscissae and values.
- `x` — Evaluation point.

## Examples

### Basic Examples

```ts
pchipInterp([0, 1, 2, 3], [0, 1, 4, 9], 1.5); // => 2.21875
```

## See Also

[`hermiteInterp`](../h-2/hermiteInterp.md) takes derivative data.
