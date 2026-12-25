# nlfilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/local-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/local-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
nlfilter(image: Image2D, blockSize: number | readonly [number, number], fun: (block: Image2D) => number): Image2D
```

**See Also:** [`entropyfilt`](../d-e/entropyfilt.md) · [`rangefilt`](../r/rangefilt.md) · [`roifilt2`](../r/roifilt2.md) · [`stdfilt`](../s-v/stdfilt.md) · [`wiener2`](../w-y/wiener2.md)
<!-- END GENERATED -->

Applies a function to a sliding rectangular block (MATLAB `nlfilter`).

## Details

- `nlfilter(image, blockSize, fun)` calls `fun(block)` for every overlapping `bh x bw` block (symmetric boundary padding) and writes the returned number at the block's reference pixel, keeping the image size.
- `fun` must return one number per block; a non-function throws.

## Examples

### Basic Examples

Column maxima of a 3-tall block.

```ts
nlfilter(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  [3, 1],
  function (b) {
    return Math.max(b[0][0], b[1][0], b[2][0]);
  }
); // => [[4,5,6],[7,8,9],[7,8,9]]
```

## See Also

[`genericFilter`](../g/genericFilter.md) is the N-D window-walk with sample order, and [`roifilt2`](../r/roifilt2.md) filters one region instead of every block.
