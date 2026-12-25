# ndCorrelate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/nd-convolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/nd-convolve.ts)

**Surfaces:** functions export

**Usage**

```ts
ndCorrelate(input: NDImage, weights: NDImage, options: NDFilterOptions = {}): NDImage
```

**See Also:** [`convolveND`](../c/convolveND.md) · [`correlateND`](../c/correlateND.md) · [`imfilter`](../i-4/imfilter.md) · [`ndConvolve`](ndConvolve.md)
<!-- END GENERATED -->

Multidimensional correlation with SciPy boundary modes (`scipy.ndimage.correlate` parity).

## Details

- `ndCorrelate(input, weights, options?)` slides the kernel (flipped in neither axis) over the input with mode `'reflect'` (default), `'constant'` (`cval`), `'nearest'`, `'mirror'`, or `'wrap'`, and a per-axis `origin` offset.
- Kernel and input must share rank; empty weights throw; the output has the input's shape.

## Examples

### Basic Examples

A symmetric impulse row returns the kernel.

```ts
ndCorrelate([0, 0, 9, 0, 0], [1, 2, 1], { mode: 'constant', cval: 0 }); // => [0,9,18,9,0]
```

## See Also

[`ndConvolve`](ndConvolve.md) flips the kernel first, and [`imfilter`](../i-4/imfilter.md) is the MATLAB surface.
