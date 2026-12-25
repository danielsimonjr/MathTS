# convmtx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
convmtx(h: unknown, n: number): number[][]
```

**See Also:** [`cconv`](../c-1/cconv.md) · [`convn`](convn.md) · [`corrmtx`](corrmtx.md) · [`fftconvolve`](../f-1/fftconvolve.md) · [`fftfilt`](../f-1/fftfilt.md) · [`filter2`](../f-1/filter2.md) · [`oaconvolve`](../n-o/oaconvolve.md) · [`xcorr2`](../w-y/xcorr2.md)
<!-- END GENERATED -->

Toeplitz convolution matrix of an impulse response.

## Details

- `convmtx(h, n)` builds the `(h.length + n - 1) x n` Toeplitz matrix `M` such that `M * x` equals `conv(h, x)` for a length-`n` signal `x`, matching MATLAB `convmtx`.

## Examples

### Basic Examples

```ts
convmtx([1, 2], 3).length; // => 4
```

## See Also

[`corrmtx`](corrmtx.md) builds the data matrix of spectral estimation.
