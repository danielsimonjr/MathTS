# ifftshift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ifftshift(x: VectorMatrix, axes?: number | readonly number[]): DenseMatrix | SparseMatrix | ReturnType<typeof denseOfSize> | ReturnType<typeof sparseOfSize>
ifftshift(x: number[], axes?: number | readonly number[]): number[]
ifftshift(x: unknown, axes?: number | readonly number[]): unknown[]
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](ifft2.md)
<!-- END GENERATED -->

Undo the zero-frequency shift.

## Details

- `ifftshift(x, axes?)` rolls the array back to the layout that `fftshift` received, matching `numpy.fft.ifftshift`.

## Examples

### Basic Examples

```ts
ifftshift(fftshift([1, 2, 3, 4])); // => [1, 2, 3, 4]
```

## See Also

[`fftshift`](../f-1/fftshift.md) is the shift itself.
