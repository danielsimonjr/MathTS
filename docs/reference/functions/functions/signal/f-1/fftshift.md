# fftshift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fftshift(x: VectorMatrix, axes?: number | readonly number[]): DenseMatrix | SparseMatrix | ReturnType<typeof denseOfSize> | ReturnType<typeof sparseOfSize>
fftshift(x: number[], axes?: number | readonly number[]): number[]
fftshift(x: unknown, axes?: number | readonly number[]): unknown[]
```

**See Also:** [`fft2`](fft2.md) · [`fftfreq`](fftfreq.md) · [`fftn`](fftn.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](../i-1/ifft2.md) · [`ifftn`](../i-1/ifftn.md)
<!-- END GENERATED -->

Move zero frequency to the center.

## Details

- `fftshift(x, axes?)` rolls the array so that the zero-frequency bin sits in the middle along each chosen axis (default: all), matching `numpy.fft.fftshift`, and keeps the shape.
- `ifftshift` is the inverse roll.

## Examples

### Basic Examples

```ts
fftshift([1, 2, 3, 4]); // => [3, 4, 1, 2]
```

## See Also

[`ifftshift`](../i-1/ifftshift.md) undoes the shift.
