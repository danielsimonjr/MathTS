# deconvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-smoothing.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
deconvolve(signal: Vec | VectorMatrix, divisor: Vec | VectorMatrix): DeconvolveResult
```

**See Also:** [`firls`](../f-2/firls.md) · [`firwinBandpass`](../f-2/firwinBandpass.md) · [`remez`](../r-1/remez.md) · [`savgol`](../s-1/savgol.md) · [`wiener`](../w-y/wiener.md)
<!-- END GENERATED -->

FIR deconvolution.

## Details

- `deconvolve(signal, divisor)` divides the sequences by long division and returns `{ quotient, remainder, signal }` with `conv(divisor, quotient) + remainder = signal` (SciPy `deconvolve`).
- The `quotient` has `signal.length - divisor.length + 1` samples and the remainder is 0 when the divisor divides exactly.

## Examples

### Basic Examples

```ts
deconvolve([1, 2, 3, 4], [1, 1]).quotient; // => [1, 1, 2]
```

## See Also

[`conv2`](../c-2/conv2.md) is the forward convolution.
