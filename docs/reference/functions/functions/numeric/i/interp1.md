# interp1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/interp1d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/interp1d.ts)

**Surfaces:** functions export

**Usage**

```ts
interp1(x: SplineVectorInput, v: SplineVectorInput, xq: number, method?: Interp1Method, extrap?: 'extrap' | number): number
interp1(x: SplineVectorInput, v: SplineVectorInput, xq: SplineVectorInput, method?: Interp1Method, extrap?: 'extrap' | number): number[]
interp1(x: NumericOrUnitVector, v: NumericOrUnitVector, xq: NumericOrUnit, method?: Interp1Method, extrap?: 'extrap' | NumericOrUnit): NumericOrUnit
interp1(x: NumericOrUnitVector, v: NumericOrUnitVector, xq: NumericOrUnitVector, method?: Interp1Method, extrap?: 'extrap' | NumericOrUnit): NumericOrUnit[]
interp1(x: SplineVectorInput | NumericOrUnitVector, v: SplineVectorInput | NumericOrUnitVector, xq: number | SplineVectorInput | NumericOrUnit | NumericOrUnitVector, method: Interp1Method = 'linear', extrap?: 'extrap' | NumericOrUnit): number |...
```

**See Also:** [`interp`](interp.md) · [`interp1d`](interp1d.md) · [`interpft`](interpft.md) · [`linterp`](../l-1/linterp.md)
<!-- END GENERATED -->

MATLAB-style 1-D data interpolation with methods (MATLAB `interp1`).

## Details

- `interp1(x, v, xq, method?, extrap?)` interpolates the samples `(x, v)` at the query or query vector `xq` with one method: `'linear'` (default), `'nearest'`, `'next'`, `'previous'`, `'pchip'`, `'cubic'`/`'v5cubic'`, `'spline'` or `'makima'`.
- `'spline'`, `'pchip'` and `'makima'` extrapolate by default; the other methods return `NaN` out of bounds unless `extrap` is `'extrap'` or a numeric fill value.
- The samples may carry units; the queries then share `x`'s dimension and the fill value `v`'s unit.

## Examples

### Basic Examples

Different methods on the parabola samples:

```ts
interp1([0, 1, 2, 3], [0, 1, 4, 9], [0.5, 1.5, 2.5], 'spline'); // => [0.25, 2.25, 6.25]
interp1([0, 1, 2, 3], [0, 1, 4, 9], 2.5, 'cubic'); // => 6.25
```

Extrapolation beyond the last sample, linear:

```ts
interp1([0, 1, 2, 3], [0, 1, 4, 9], 3.5, 'linear', 'extrap'); // => 11.5
```

## See Also

[`interp`](interp.md) is the NumPy form, and `csapi` packages the spline method in object form.
