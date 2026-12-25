# correlateND

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/nd-convolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/nd-convolve.ts)

**Surfaces:** functions export

**Usage**

```ts
correlateND(input: NDImage, weights: NDImage, options?: NDFilterOptions): NDImage
```

**See Also:** [`convolveND`](convolveND.md) · [`imfilter`](../i-4/imfilter.md) · [`ndConvolve`](../n-q/ndConvolve.md) · [`ndCorrelate`](../n-q/ndCorrelate.md)
<!-- END GENERATED -->

Alias of [`ndCorrelate`](../n-q/ndCorrelate.md) for N-D correlation (`scipy.ndimage.correlate` parity).

## Details

- `correlateND(input, weights, options?)` is the same function object as [`ndCorrelate`](../n-q/ndCorrelate.md): a true correlation with SciPy `mode`/`cval`/`origin` options, no kernel flip.
- Both names are independent public exports of `@danielsimonjr/mathts-functions`.

## Examples

### Basic Examples

```ts
correlateND([0, 0, 9, 0, 0], [1, 2, 1], { mode: 'constant', cval: 0 }); // => [0,9,18,9,0]
```

## See Also

[`ndCorrelate`](../n-q/ndCorrelate.md) is the same function, and [`convolveND`](convolveND.md) is the flipped form.
