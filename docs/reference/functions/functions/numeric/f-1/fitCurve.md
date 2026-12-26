# fitCurve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/fit-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/fit-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
fitCurve(x: SplineVectorInput, y: SplineVectorInput, type: FitType | string, options: FitObjectOptions = {}): CurveFitObject
```

**See Also:** [`cfit`](../c-1/cfit.md) · [`confint`](../c-1/confint.md) · [`fitSurface`](fitSurface.md) · [`fittype`](fittype.md) · [`predint`](../p/predint.md) · [`sfit`](../s-1/sfit.md)
<!-- END GENERATED -->

Fit a named MATLAB model to curve data (MATLAB `fit`).

## Details

- `fitCurve(x, y, type, options?)` fits the model `type` — a library string such as `'poly2'` or `'exp1'`, or a [`fittype`](fittype.md) object — to the data `(x, y)` and returns a `CurveFitObject` with the `coefficients` and full `statistics` (goodness of fit, covariance, residuals, Jacobian).
- One independent variable is required; two variables belong to `fitSurface`, and the model must match that shape.
- `options.exclude` drops points (see [`excludedata`](../e/excludedata.md)), and the weighting, bounds and solver settings follow the MATLAB fit options.

## Examples

### Basic Examples

Fit `y = x^2` with a quadratic and read the coefficients:

```ts
fitCurve([0, 1, 2, 3], [0, 1, 4, 9], 'poly2').coefficients; // => [1, 0, 0]
```

### Properties and Relations

The fit object evaluates outside the data:

```ts
fitCurve([0, 1, 2, 3], [0, 1, 4, 9], 'poly2').evaluate(5); // => 25.000000000000007
```

## See Also

[`fitSurface`](fitSurface.md) is the two-variable form, [`fittype`](fittype.md) defines custom models, and [`confint`](../c-1/confint.md) bounds the coefficients.
