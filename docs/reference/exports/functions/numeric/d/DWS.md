# DWS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/durbin-watson-spline.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/durbin-watson-spline.ts)

**Surfaces:** functions export

**Usage**

```ts
DWS(b: BinterpResult | SplineVectorInput): number
```

**See Also:** [`Spline2`](../s-1/Spline2.md)
<!-- END GENERATED -->

Durbin-Watson statistic of a Mathcad spline fit.

## Details

- `DWS(b)` computes the Durbin-Watson statistic of the residuals of a [`Spline2`](../s-1/Spline2.md) fit — the same spline object's property `.dw` — as a value in `[0, 4]`.
- A statistic near `2` says the residuals are uncorrelated; near `0` positive and near `4` negative residual autocorrelation.
- The argument may also be the result object or vector of `Spline2`, but not raw data.

## Examples

### Basic Examples

```ts
DWS(Spline2([0, 1, 2, 3, 4, 5, 6], [0, 1, 3.8, 9.2, 15.9, 25.2, 36.1], 2)); // => 3.6257142857142917
```

### Properties and Relations

The result object carries the same statistic:

```ts
Spline2([0, 1, 2, 3, 4, 5, 6], [0, 1, 3.8, 9.2, 15.9, 25.2, 36.1], 2).dw; // => 3.6257142857142917
```

## See Also

[`Binterp`](../b-1/Binterp.md) and [`Spline2`](../s-1/Spline2.md) build the fits this statistic scores.
