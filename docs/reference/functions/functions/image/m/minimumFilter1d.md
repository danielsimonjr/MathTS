# minimumFilter1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/line-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/line-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
minimumFilter1d(input: NDImage, size: number, options: LineFilterOptions = {}): NDImage
```

**See Also:** [`convolve1d`](../c/convolve1d.md) · [`correlate1d`](../c/correlate1d.md) · [`genericFilter1d`](../g/genericFilter1d.md) · [`maximumFilter1d`](maximumFilter1d.md) · [`uniformFilter1d`](../s-v/uniformFilter1d.md)
<!-- END GENERATED -->

Sliding minimum along one axis (`scipy.ndimage.minimum_filter1d` parity).

## Details

- `minimumFilter1d(input, size, options?)` slides a window of length `size` along `axis` (default `-1`) and writes the window minimum.
- Options: `mode` (default `'reflect'`), `cval`, and `origin`; a window containing `NaN` gives `NaN`.

## Examples

### Basic Examples

```ts
minimumFilter1d([5, 3, 8, 1, 9], 3); // => [3,3,1,1,1]
```

## See Also

[`maximumFilter1d`](../m/maximumFilter1d.md) is the paired maximum, and [`minimumFilter`](../m/minimumFilter.md) runs over N-D windows.
