# savgol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-smoothing.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
savgol(x: Vec, windowLength: number, polyorder: number, opts?: SavgolFilterOptions): number[]
savgol(x: VectorMatrix, windowLength: number, polyorder: number, opts?: SavgolFilterOptions): OutputMatrix
```

**See Also:** [`deconvolve`](../d-1/deconvolve.md) · [`firls`](../f-2/firls.md) · [`firwinBandpass`](../f-2/firwinBandpass.md) · [`remez`](../r-1/remez.md) · [`wiener`](../w-y/wiener.md)
<!-- END GENERATED -->

Savitzky-Golay smoothing (SciPy name).

## Details

- `savgol(x, windowLength, polyorder, opts?)` fits a polynomial of `polyorder` in each window of `windowLength` samples and evaluates it at the center (SciPy `savgol_filter`, default mode `'interp'`).
- The options add the derivative order `deriv`, the sample spacing `delta`, the boundary `mode` and its `cval`.

## Examples

### Basic Examples

```ts
savgol([0, 0, 0, 3, 0, 0, 0], 5, 2); // => [-0.4285714285714286, 0.5142857142857141, 1.0285714285714285, 1.457142857142857, 1.0285714285714285, 0.5142857142857141, -0.4285714285714286]
```

## See Also

[`wiener`](../w-y/wiener.md) adapts instead of fitting a polynomial.
