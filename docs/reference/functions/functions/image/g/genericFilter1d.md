# genericFilter1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/line-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/line-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
genericFilter1d(input: NDImage, fn: LineFilterFunction, filterSize: number, options: LineFilterOptions = {}): NDImage
```

**See Also:** [`convolve1d`](../c/convolve1d.md) · [`correlate1d`](../c/correlate1d.md) · [`maximumFilter1d`](../m/maximumFilter1d.md) · [`minimumFilter1d`](../m/minimumFilter1d.md) · [`uniformFilter1d`](../s-v/uniformFilter1d.md)
<!-- END GENERATED -->

Applies a function to each boundary-extended line along one axis (`scipy.ndimage.generic_filter1d` parity).

## Details

- `genericFilter1d(input, fn, filterSize, options?)` pads each line along `axis` by `floor(filterSize / 2) + origin` samples on the left and the remaining `filterSize - 1` on the right, then calls `fn(paddedLine, lineLength)`.
- The callback must return an array of the original line length; anything else throws. Options: `axis` (default `-1`), `mode` (default `'reflect'`), `cval`, and `origin`.

## Examples

### Basic Examples

Three-point sums with the reflect boundary.

```ts
genericFilter1d(
  [1, 2, 4],
  function (p, n) {
    return Array.from({ length: n }, function (_, i) {
      return p[i] + p[i + 1] + p[i + 2];
    });
  },
  3
); // => [4,7,10]
```

## See Also

[`genericFilter`](genericFilter.md) walks 2-D-and-up windows instead of lines.
