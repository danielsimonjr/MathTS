# fftfreq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
fftfreq(n: number, d: number = 1): number[]
```

**See Also:** [`fft2`](fft2.md) · [`fftn`](fftn.md) · [`fftshift`](fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](../i-1/ifft2.md) · [`ifftn`](../i-1/ifftn.md)
<!-- END GENERATED -->

Frequencies of the DFT bins.

## Details

- `fftfreq(n, d?)` returns `[0, 1, …, ceil(n/2) - 1, -floor(n/2), …, -1] / (n · d)`, the frequencies of the full DFT bins, with `d` the sample spacing (default 1).

## Examples

### Basic Examples

```ts
fftfreq(4); // => [0, 0.25, -0.5, -0.25]
```

## See Also

[`rfftfreq`](../r-1/rfftfreq.md) keeps the non-redundant half, and [`fftshift`](fftshift.md) sorts the spectrum for these frequencies.
