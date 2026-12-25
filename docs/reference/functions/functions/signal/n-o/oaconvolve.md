# oaconvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
oaconvolve(a: number[], b: number[], mode?: ConvMode, axes?: readonly number[]): number[]
oaconvolve(a: number[][], b: number[][], mode?: ConvMode, axes?: readonly number[]): number[][]
oaconvolve(a: unknown, b: unknown, mode?: ConvMode, axes?: readonly number[]): unknown
oaconvolve(a: unknown, b: unknown, mode: ConvMode = 'full', axes?: readonly number[]): unknown
```

**See Also:** [`cconv`](../c-1/cconv.md) · [`convmtx`](../c-2/convmtx.md) · [`convn`](../c-2/convn.md) · [`corrmtx`](../c-2/corrmtx.md) · [`fftconvolve`](../f-1/fftconvolve.md) · [`fftfilt`](../f-1/fftfilt.md) · [`filter2`](../f-1/filter2.md) · [`xcorr2`](../w-y/xcorr2.md)
<!-- END GENERATED -->

Overlap-add FFT convolution.

## Details

- `oaconvolve(a, b, mode?, axes?)` convolves with the exact FFT in overlap-add blocks when one input is much longer than the other, and falls back to plain FFT convolution otherwise, matching `scipy.signal.oaconvolve`.

## Examples

### Basic Examples

```ts
oaconvolve([1, 2], [1, 1]); // => [1, 3, 2]
```

## See Also

[`fftconvolve`](../f-1/fftconvolve.md) is the plain FFT path.
