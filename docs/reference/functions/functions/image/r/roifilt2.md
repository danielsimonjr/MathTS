# roifilt2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/local-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/local-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
roifilt2(kernel: Image2D, image: Image2D, mask: Image2D): Image2D
roifilt2(image: Image2D, mask: Image2D, fun: (img: Image2D) => Image2D): Image2D
roifilt2(first: Image2D, second: Image2D, third: Image2D | ((img: Image2D) => Image2D)): Image2D
```

**See Also:** [`entropyfilt`](../d-e/entropyfilt.md) · [`nlfilter`](../n-q/nlfilter.md) · [`rangefilt`](rangefilt.md) · [`stdfilt`](../s-v/stdfilt.md) · [`wiener2`](../w-y/wiener2.md)
<!-- END GENERATED -->

Filters only the region a mask selects, in two forms (MATLAB `roifilt2`).

## Details

- Kernel form: `roifilt2(kernel, image, mask)` filters the whole image with `kernel`, then copies the filtered values only where `mask` is nonzero (the rest keeps the original).
- Callback form: `roifilt2(image, mask, fun)` calls `fun(image)` once on the whole image and copies the result into the masked region.
- The mask must match the image size.

## Examples

### Basic Examples

The kernel sums the 2x2 window with zero padding; only the two on-diagonal pixels keep the filtered value.

```ts
roifilt2(
  [
    [1, 1],
    [1, 1],
  ],
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0],
    [0, 1],
  ]
); // => [[10,2],[3,4]]
```

## See Also

[`nlfilter`](../n-q/nlfilter.md) slides a function over every block.
