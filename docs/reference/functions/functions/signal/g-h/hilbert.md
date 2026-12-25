# hilbert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/signal-filter-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/signal-filter-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
hilbert(x: Vec, nOrOpts?: number | HilbertOptions, axis?: number): Complex[]
hilbert(x: number[][], nOrOpts?: number | HilbertOptions, axis?: number): Complex[][]
hilbert(x: unknown, nOrOpts?: number | HilbertOptions, axis?: number): unknown
hilbert(x: unknown, nOrOpts?: number | HilbertOptions, axis?: number): unknown
```

**See Also:** [`decimate`](../d-1/decimate.md) · [`filtfilt`](../f-1/filtfilt.md) · [`lfilterZi`](../l/lfilterZi.md) · [`sosfiltfilt`](../s-2/sosfiltfilt.md)
<!-- END GENERATED -->

Analytic signal of a real signal.

## Details

- `hilbert(x, n?, axis?)` returns the complex analytic signal `x + j·H(x)`, doubling the positive frequencies of the Fourier transform and clearing the negative ones, matching `scipy.signal.hilbert` and MATLAB `hilbert`.
- `n` zero-pads the transform; a Matrix input has an `axis` option.

## Examples

### Basic Examples

```ts
const a = hilbert([1, 0, -1, 0]);
a[1].im; // => 1
a[1].re; // => 0
```

## See Also

[`instfreq`](../i-3/instfreq.md) reads the phase of this signal, and [`fsst`](../f-3/fsst.md) uses it as its core.
