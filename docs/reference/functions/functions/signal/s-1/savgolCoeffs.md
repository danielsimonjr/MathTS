# savgolCoeffs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
savgolCoeffs(windowLength: number, polyorder: number, opts?: SavgolCoeffsOptions): number[]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolFilter`](savgolFilter.md)
<!-- END GENERATED -->

Savitzky-Golay FIR coefficients.

## Details

- `savgolCoeffs(windowLength, polyorder, deriv?, delta?, pos?, mode?)` solves the minimum-norm least squares over the Vandermonde basis by QR (SciPy `savgol_coeffs`).

## Examples

### Basic Examples

```ts
savgolCoeffs(5, 2); // => [-0.0857142857142858, 0.34285714285714286, 0.48571428571428577, 0.34285714285714286, -0.08571428571428574]
```

## See Also

[`savgol`](../s-1/savgol.md) applies such a filter to a signal.
