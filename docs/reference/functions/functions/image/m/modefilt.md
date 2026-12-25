# modefilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/median-order.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/median-order.ts)

**Surfaces:** functions export

**Usage**

```ts
modefilt(image: Image2D, filterSize?: number | readonly [number, number], options?: ModefiltOptions): Image2D
modefilt(image: Image3D, filterSize?: number | readonly [number, number, number], options?: ModefiltOptions): Image3D
modefilt(image: NDImage, filterSize: number | readonly number[] = 3, options: ModefiltOptions = {}): NDImage
```

**See Also:** [`medfilt2`](medfilt2.md) · [`medfilt3`](medfilt3.md) · [`medianFilter`](medianFilter.md) · [`ordfilt2`](../n-q/ordfilt2.md)
<!-- END GENERATED -->

Mode (most frequent value) filter over an odd box window (Mathcad `modefilt`).

## Details

- `modefilt(image, filterSize?, options?)` writes the most frequent value in each odd box window; ties break toward the smaller value.
- `filterSize` is a positive odd integer or per-axis array (default `3`); `options.padding` is a fill number (default `'replicate'` mode) or a boundary mode name.
- Accepts 1-D, 2-D, or 3-D arrays only.

## Examples

### Basic Examples

```ts
modefilt(
  [
    [
      [1, 1, 2],
      [2, 2, 2],
    ],
  ],
  3
); // => [[[1,2,2],[2,2,2]]]
```

## See Also

[`medianFilter`](medianFilter.md) takes the middle order statistic instead of the most frequent value.
