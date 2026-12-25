# rfftfreq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
rfftfreq(n: number, d: number = 1): number[]
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](../i-1/ifft2.md)
<!-- END GENERATED -->

Frequencies of the `rfft` bins.

## Details

- `rfftfreq(n, d?)` returns `[0, 1, …, floor(n / 2)] / (n · d)`, the frequencies of the non-redundant `rfft` bins, with `d` the sample spacing (default 1).

## Examples

### Basic Examples

```ts
rfftfreq(4); // => [0, 0.25, 0.5]
```

## See Also

[`fftfreq`](../f-1/fftfreq.md) includes the negative frequencies too.
