# lspline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/cubic-splines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/cubic-splines.ts)

**Surfaces:** functions export

**Usage**

```ts
lspline(x: SplineVectorInput, y: SplineVectorInput): MathcadSplineEvaluator
lspline(x: SplineVectorInput, y: SplineVectorInput, xq: number): number
lspline(x: SplineVectorInput, y: SplineVectorInput, xq: SplineVectorInput): number[]
lspline(x: NumericOrUnitVector, y: NumericOrUnitVector): UnitSplineEvaluator
lspline(x: NumericOrUnitVector, y: NumericOrUnitVector, xq: NumericOrUnit): NumericOrUnit
lspline(x: NumericOrUnitVector, y: NumericOrUnitVector, xq: NumericOrUnitVector): NumericOrUnit[]
lspline(x: SplineVectorInput | NumericOrUnitVector, y: SplineVectorInput | NumericOrUnitVector, xq?: number | SplineVectorInput | NumericOrUnit | NumericOrUnitVector): | MathcadSplineEvaluator | number | number[] | UnitSplineEvaluator | Numeric...
```

**See Also:** [`csape`](../c-1/csape.md) · [`csapi`](../c-1/csapi.md) · [`pspline`](../p/pspline.md) · [`spline`](../s-2/spline.md)
<!-- END GENERATED -->

Mathcad linear-spline evaluator.

## Details

- `lspline(vx, vy)` builds the natural cubic spline through the samples (Mathcad's `lspline`: second derivative zero at both ends) as a callable; `lspline(vx, vy, x)` evaluates at once, and unit samples carry into the values.
- The callable is the object `interp` accepts in its Mathcad form; `pspline` shares the machinery.

## Examples

### Basic Examples

Evaluate the natural spline at the midpoint of the first interval:

```ts
lspline([0, 1, 2], [0, 1, 4])(1.5); // => 2.3125
```

## See Also

[`interp`](../i/interp.md) reads it in the Mathcad form, and `cspline`/`pspline` are the smoother Mathcad siblings.
