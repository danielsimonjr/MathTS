# cfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/fit-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/fit-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
cfit(type: FitType | string, coefficients: SplineVectorInput, problem: SplineVectorInput = []): CurveFitObject
```

**See Also:** [`confint`](confint.md) · [`fitCurve`](../f-1/fitCurve.md) · [`fitSurface`](../f-1/fitSurface.md) · [`fittype`](../f-1/fittype.md) · [`predint`](../p/predint.md) · [`sfit`](../s-1/sfit.md)
<!-- END GENERATED -->

Curve-fit object of a named or custom model with fixed coefficients (MATLAB `cfit`).

## Details

- `cfit(type, coefficients, problem?)` builds a `CurveFitObject` from the same fit types [`fittype`](../f-1/fittype.md) names — a string like `'poly2'` or a library type object — directly at the given coefficients, with no data and no statistics.
- The object evaluates with `evaluate(x)`, integrates with `integrate(x, xStart)` (from `xStart` to `x`), and differentiates with `differentiate(x, dOrder)`; use [`fitCurve`](../f-1/fitCurve.md) when statistics are needed.
- `problem` carries the values of problem-dependent parameters the type declares.

## Examples

### Basic Examples

```ts
const f = cfit('poly2', [1, 0, -2]);
f.evaluate(3); // => 7
f.integrate(3, 0); // => 3
```

## See Also

[`fittype`](../f-1/fittype.md) defines the type alone, [`fitCurve`](../f-1/fitCurve.md) fits coefficients to data, and [`sfit`](../s-1/sfit.md) is the surface counterpart.
