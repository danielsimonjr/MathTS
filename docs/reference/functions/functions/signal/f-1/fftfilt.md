# fftfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fftfilt(b: unknown, x: unknown, n?: number): number[]
```

**See Also:** [`cconv`](../c-1/cconv.md) · [`convmtx`](../c-2/convmtx.md) · [`convn`](../c-2/convn.md) · [`corrmtx`](../c-2/corrmtx.md) · [`fftconvolve`](fftconvolve.md) · [`filter2`](filter2.md) · [`oaconvolve`](../n-o/oaconvolve.md) · [`xcorr2`](../w-y/xcorr2.md)
<!-- END GENERATED -->

Overlap-add FIR filtering.

## Details

- `fftfilt(b, x, n?)` filters the signal with FIR coefficients `b` in FFT blocks of length `n` (default chosen by the implementation), matching MATLAB `fftfilt`.
- The result equals `lfilter(b, [1], x)` at the same length, at the O(N log M) cost.

## Examples

### Basic Examples

```ts
fftfilt([1, 0.5], [1, 2, 3]); // => [1, 2.5, 4]
```

## See Also

[`lfilter`](../l/lfilter.md) is the direct-form filter with the same result.
