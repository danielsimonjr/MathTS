# pspline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/cubic-splines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/cubic-splines.ts)

**Surfaces:** functions export

**Usage**

```ts
pspline(x: SplineVectorInput, y: SplineVectorInput): MathcadSplineEvaluator
pspline(x: SplineVectorInput, y: SplineVectorInput, xq: number): number
pspline(x: SplineVectorInput, y: SplineVectorInput, xq: SplineVectorInput): number[]
pspline(x: NumericOrUnitVector, y: NumericOrUnitVector): UnitSplineEvaluator
pspline(x: NumericOrUnitVector, y: NumericOrUnitVector, xq: NumericOrUnit): NumericOrUnit
pspline(x: NumericOrUnitVector, y: NumericOrUnitVector, xq: NumericOrUnitVector): NumericOrUnit[]
pspline(x: SplineVectorInput | NumericOrUnitVector, y: SplineVectorInput | NumericOrUnitVector, xq?: number | SplineVectorInput | NumericOrUnit | NumericOrUnitVector): | MathcadSplineEvaluator | number | number[] | UnitSplineEvaluator | Numeric...
```

**See Also:** [`csape`](../c-1/csape.md) · [`csapi`](../c-1/csapi.md) · [`lspline`](../l-1/lspline.md) · [`spline`](../s-2/spline.md)
<!-- END GENERATED -->

Mathcad parabolic-spline evaluator.

## Details

- `pspline(vx, vy)` builds the smooth spline through the samples as a callable — the Mathcad `pspline` surface, sharing its machinery with `lspline`; `pspline(vx, vy, x)` evaluates at once, and unit samples carry into the values.
- The callable is the object `interp` accepts in its Mathcad form.

## Examples

### Basic Examples

```ts
pspline([0, 1, 2, 3], [0, 1, 4, 9])(1.5); // => 2.25
```

## See Also

[`lspline`](../l-1/lspline.md) is the natural-cubic sibling, and `interp`'s Mathcad form reads both.
