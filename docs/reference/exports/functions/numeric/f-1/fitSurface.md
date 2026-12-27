# fitSurface

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/fit-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/fit-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
fitSurface(x: SplineVectorInput, y: SplineVectorInput, z: SplineVectorInput, type: FitType | string, options: FitObjectOptions = {}): SurfaceFitObject
```

**See Also:** [`cfit`](../c-1/cfit.md) · [`confint`](../c-1/confint.md) · [`fitCurve`](fitCurve.md) · [`fittype`](fittype.md) · [`predint`](../p/predint.md) · [`sfit`](../s-1/sfit.md)
<!-- END GENERATED -->

Fit a surface model to scattered data (MATLAB `fit` over two variables).

## Details

- `fitSurface(x, y, z, type, options?)` fits a two-variable model — `"poly11"`, `"poly22"`, a library surface type or a [`fittype`](fittype.md) object — to the scattered points `(x[i], y[i], z[i])`, returning an `sfit` object with the `coefficients` and full `statistics` as [`fitCurve`](fitCurve.md) does.
- One independent variable must move to `fitCurve`; the model type declares two variables, and the call rejects a single-variable type.
- The evaluation, integration and differencing methods of the surface object read like the curve object's, in two variables.

## Examples

### Basic Examples

Fit the plane `z = 1 + 2x + 3y` to four corner points:

```ts
const f = fitSurface([0, 1, 0, 1], [0, 0, 1, 1], [1, 3, 4, 6], 'poly11');
f.coefficients; // => [1, 2, 3]
```

## See Also

[`fitCurve`](fitCurve.md) is the one-variable form, and [`confint`](../c-1/confint.md) bounds the surface coefficients too.
