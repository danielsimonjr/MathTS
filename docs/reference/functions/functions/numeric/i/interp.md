# interp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/interp1d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/interp1d.ts)

**Surfaces:** functions export

**Usage**

```ts
interp(x: number, xp: SplineVectorInput, fp: SplineVectorInput, leftOrOpts?: number | InterpOptions, rightVal?: number): number
interp(x: SplineVectorInput, xp: SplineVectorInput, fp: SplineVectorInput, leftOrOpts?: number | InterpOptions, rightVal?: number): number[]
interp(vs: MathcadSplineEvaluator | PPoly | PPForm, vx: SplineVectorInput, vy: SplineVectorInput, x: number): number
interp(vs: MathcadSplineEvaluator | PPoly | PPForm, vx: SplineVectorInput, vy: SplineVectorInput, x: SplineVectorInput): number[]
interp(x: NumericOrUnit, xp: NumericOrUnitVector, fp: NumericOrUnitVector, opts?: UnitInterpOptions): NumericOrUnit
interp(x: NumericOrUnitVector, xp: NumericOrUnitVector, fp: NumericOrUnitVector, opts?: UnitInterpOptions): NumericOrUnit[]
interp(vs: UnitSplineEvaluator, vx: NumericOrUnitVector, vy: NumericOrUnitVector, x: NumericOrUnit): NumericOrUnit
interp(xOrVs: | number | NumericOrUnit | NumericOrUnitVector | UnitSplineEvaluator | SplineVectorInput | MathcadSplineEvaluator | PPoly | PPForm, xpInput: SplineVectorInput | NumericOrUnitVector, fpInput: SplineVectorInput | NumericOrUnitVecto...
```

**See Also:** [`interp1`](interp1.md) · [`interp1d`](interp1d.md) · [`interpft`](interpft.md) · [`linterp`](../l-1/linterp.md)
<!-- END GENERATED -->

Piecewise-linear interpolation, NumPy or Mathcad form (NumPy `interp`).

## Details

- `interp(x, xp, fp, left?, right?)` interpolates at the query points `x` in the piecewise-linear sense through `(xp, fp)`; out-of-range queries clamp to `left` (default `fp[0]`) and `right` (default the last sample), and `opts.period` wraps periodic data.
- A scalar `x` returns a number, an array an array.
- The Mathcad form `interp(vs, vx, vy, x)` evaluates a spline built by `lspline`, `pspline` or `cspline` (or any `PPForm`) at `x` instead.
- Unit samples carry into the result; the queries must share `xp`'s dimension.

## Examples

### Basic Examples

Clamping at both ends:

```ts
interp([-1, 0.5, 9], [0, 1, 2, 4, 7], [0, 2, 3, 3.5, 9]); // => [0, 1, 9]
```

### Properties & Relations

The Mathcad form reads a spline evaluator:

```ts
interp(lspline([0, 1, 2], [0, 1, 4]), 0.5, 0, 1, 2); // => 1
```

## See Also

[`interp1`](interp1.md) is the MATLAB-shaped sibling, and [`linterp`](../l-1/linterp.md) is the linear form under another name.
