# confint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/fit-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/fit-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
confint(fitobject: CurveFitObject | SurfaceFitObject, level = 0.95): [number[], number[]]
```

**See Also:** [`cfit`](cfit.md) · [`fitCurve`](../f-1/fitCurve.md) · [`fitSurface`](../f-1/fitSurface.md) · [`fittype`](../f-1/fittype.md) · [`predint`](../p/predint.md) · [`sfit`](../s-1/sfit.md)
<!-- END GENERATED -->

Confidence intervals of the coefficients of a fit (MATLAB `confint`).

## Details

- `confint(fitobject, level?)` returns two rows, `[lower, upper]`, of the coefficient confidence bounds at the level `level` (default `0.95`), computed from the t quantile over the residual degrees of freedom.
- The fit must come from [`fitCurve`](../f-1/fitCurve.md) or `fitSurface` and hold more data points than coefficients, or the call throws; a coefficient sitting at a parameter bound reports `NaN`.
- Per-point confidence of the fitted curve itself comes from [`predint`](../p/predint.md), and the Mathcad-style limits of hand-fit parameters from `confidence`.

## Examples

### Basic Examples

Fit `y = x^2` and read the coefficient intervals; all three coefficients sit essentially at their true values:

```ts
confint(fitCurve([0, 1, 2, 3], [0, 1, 4, 9], 'poly2'));
// => [[0.9999999999999877, -4.3847516572773687e-14, -2.508260064888533e-14], [1.0000000000000142, 3.910000322299629e-14, 2.656880740927193e-14]]
```

The two rows are the lower and upper bounds per coefficient:

```ts
confint(fitCurve([0, 1, 2, 3], [0, 1, 4, 9], 'poly2'))[0].length; // => 3
```

## See Also

[`predint`](../p/predint.md) bounds the next observation, [`confidence`](confidence.md) is the Mathcad form over raw parameters, and [`sfit`](../s-1/sfit.md) holds a surface fit object.
