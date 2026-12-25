# convolveND

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/nd-convolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/nd-convolve.ts)

**Surfaces:** functions export

**Usage**

```ts
convolveND(input: NDImage, weights: NDImage, options?: NDFilterOptions): NDImage
```

**See Also:** [`correlateND`](correlateND.md) · [`imfilter`](../i-4/imfilter.md) · [`ndConvolve`](../n-q/ndConvolve.md) · [`ndCorrelate`](../n-q/ndCorrelate.md)
<!-- END GENERATED -->

Alias of [`ndConvolve`](../n-q/ndConvolve.md) for N-D convolution (`scipy.ndimage.convolve` parity).

## Details

- `convolveND(input, weights, options?)` is the same function object as [`ndConvolve`](../n-q/ndConvolve.md): it flips the kernel along every axis and correlates, with SciPy `mode`/`cval`/`origin` options.
- Both names are independent public exports of `@danielsimonjr/mathts-functions`, so pages exist for both spellings.

## Examples

### Basic Examples

```ts
convolveND([0, 0, 9, 0, 0], [1, 2, 1], { mode: 'constant', cval: 0 }); // => [0,9,18,9,0]
```

## See Also

[`ndConvolve`](../n-q/ndConvolve.md) is the same function, and [`correlateND`](../c/correlateND.md) is the unflipped form.
