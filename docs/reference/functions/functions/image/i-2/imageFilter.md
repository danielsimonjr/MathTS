# imageFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/neighborhood-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/neighborhood-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
imageFilter<T extends RasterImage>(fn: (neighborhood: Image2D) => number, image: T, radius: number, options: ImageFilterOptions = {}): T
```

**See Also:** [`commonestFilter`](../c/commonestFilter.md) · [`harmonicMeanFilter`](../h/harmonicMeanFilter.md) · [`rangeFilter`](../r/rangeFilter.md) · [`standardDeviationFilter`](../s-v/standardDeviationFilter.md)
<!-- END GENERATED -->

Applies a function to every full neighborhood (Wolfram `ImageFilter`).

## Details

- `imageFilter(fn, image, radius, options?)` calls `fn` with the `(2 * radius + 1) x (2 * radius + 1)` neighborhood matrix of every pixel, channel by channel; `options.padding` is a boundary mode or fill (default `'nearest'`). The callback must return one number.

## Examples

### Basic Examples

3x3 local maximum.

```ts
imageFilter(
  function (m) {
    return Math.max.apply(null, m.flat(Infinity));
  },
  [
    [1, 3],
    [2, 0],
  ],
  1
); // => [[3,3],[3,3]]
```

## See Also

[`genericFilter`](../g/genericFilter.md) takes flat sample order instead of a matrix.
