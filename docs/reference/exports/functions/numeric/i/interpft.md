# interpft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/numeric/splines-and-interpolation/interp1d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/numeric/splines-and-interpolation/interp1d.ts)

**Surfaces:** functions export

**Usage**

```ts
interpft(x: SplineVectorInput, n: number): number[]
```

**See Also:** [`interp`](interp.md) · [`interp1`](interp1.md) · [`interp1d`](interp1d.md) · [`linterp`](../l-1/linterp.md)
<!-- END GENERATED -->

Fourier 1-D interpolation on an equispaced grid (MATLAB `interpft`).

## Details

- `interpft(v, n)` resamples the periodic band-limited signal `v` to `n` points by zero-padding (or truncating) its discrete Fourier transform; the samples are the equispaced nodes of one period.
- With no other arguments the result covers the same time span; `opts` selects the axis for N-D input.

## Examples

### Basic Examples

Resample four samples to six:

```ts
interpft([1, 2, 3, 4], 6); // => [1, 1.3839745962155616, 2.3839745962155607, 3, 4.116025403784438, 3.1160254037844384]
```

## See Also

The trigonometric interpolation behind it is the FFT in the `signal` domain, and [`interp1`](interp1.md) handles non-periodic samples.
