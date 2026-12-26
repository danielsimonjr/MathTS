# predint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/fit-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/fit-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
predint(fitobject: CurveFitObject | SurfaceFitObject, x: SplineVectorInput | readonly (readonly [number, number])[], options: PredintOptions = {}): [number, number][]
```

**See Also:** [`cfit`](../c-1/cfit.md) · [`confint`](../c-1/confint.md) · [`fitCurve`](../f-1/fitCurve.md) · [`fitSurface`](../f-1/fitSurface.md) · [`fittype`](../f-1/fittype.md) · [`sfit`](../s-1/sfit.md)
<!-- END GENERATED -->

Prediction intervals of a fit (MATLAB `predint`).

## Details

- `predint(fitobject, x, options?)` returns `[lower, upper]` per point of a curve (one coordinate) or surface (`[x, y]` pairs) fit; `options.level` (default `0.95`), `options.intopt` (`'observation'` default, or `'functional'`) and `options.simopt` (`'off'` or `'on'`) shape the band.
- The t quantile over the residual degrees of freedom scales the pointwise band; simultaneous bands widen further via the Working-Hotelling factor.

## Examples

### Basic Examples

Prediction band at `x = 3.5` from the `x^2` fit:

```ts
predint(fitCurve([0, 1, 2, 3], [0, 1, 4, 9], 'poly2'), [3.5]);
// => [[12.24999999999995, 12.250000000000057]]
```

## See Also

[`confint`](../c-1/confint.md) bounds the coefficients, and [`confidence`](../c-1/confidence.md) the raw parameters.
