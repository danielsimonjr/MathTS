# linterp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/interp1d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/interp1d.ts)

**Surfaces:** functions export

**Usage**

```ts
linterp(vx: SplineVectorInput, vy: SplineVectorInput, x: number): number
linterp(vx: SplineVectorInput, vy: SplineVectorInput, x: SplineVectorInput): number[]
linterp(vx: NumericOrUnitVector, vy: readonly UnitInstance[], x: NumericOrUnit): UnitInstance
linterp(vx: NumericOrUnitVector, vy: NumericOrUnitVector, x: readonly NumericOrUnit[]): NumericOrUnit[]
linterp(vx: NumericOrUnitVector | SplineVectorInput, vy: NumericOrUnitVector | SplineVectorInput, x: NumericOrUnit | SplineVectorInput | readonly NumericOrUnit[]): NumericOrUnit | number[] | NumericOrUnit[]
```

**See Also:** [`interp`](../i/interp.md) · [`interp1`](../i/interp1.md) · [`interp1d`](../i/interp1d.md) · [`interpft`](../i/interpft.md)
<!-- END GENERATED -->

Piecewise-linear interpolation (Mathcad `linterp`).

## Details

- `linterp(vx, vy, x)` interpolates between the sorted samples `(vx, vy)` at `x` exactly as `np.interp` does; outside the range it clamps to the end values, and unit samples carry into the result.

## Examples

### Basic Examples

```ts
linterp([0, 1, 2, 3], [0, 1, 4, 9], 2.5); // => 6.5
```

## See Also

[`interp`](../i/interp.md) is the NumPy-named generalization with clamping options, and `csapi` smooths between the same samples.
