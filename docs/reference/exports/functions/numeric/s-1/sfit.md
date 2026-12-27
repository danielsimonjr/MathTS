# sfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/fit-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/fit-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
sfit(type: FitType | string, coefficients: SplineVectorInput, problem: SplineVectorInput = []): SurfaceFitObject
```

**See Also:** [`cfit`](../c-1/cfit.md) · [`confint`](../c-1/confint.md) · [`fitCurve`](../f-1/fitCurve.md) · [`fitSurface`](../f-1/fitSurface.md) · [`fittype`](../f-1/fittype.md) · [`predint`](../p/predint.md)
<!-- END GENERATED -->

Surface fit object of a named two-variable model (Mathcad `sfit`).

## Details

- `sfit(type, coefficients, problem?)` instantiates a surface model type at fixed coefficients, evaluating, integrating and differentiating in two variables as the curve-side `cfit` does; the fit statistics come from `fitSurface`.

## Examples

### Basic Examples

A plane at known coefficients:

```ts
sfit('poly11', [1, 2, 3]).evaluate(1, 0); // => 3
```

## See Also

[`cfit`](../c-1/cfit.md) is the curve-side object, and [`fitSurface`](../f-1/fitSurface.md) fits coefficients to data.
