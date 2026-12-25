# minimumFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/minmax.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/minmax.ts)

**Surfaces:** functions export

**Usage**

```ts
minimumFilter(input: NDImage, sizeOrOptions?: number | readonly number[] | RankExtremumOptions, options?: RankExtremumOptions): NDImage
```

**See Also:** [`maximumFilter`](maximumFilter.md)
<!-- END GENERATED -->

Multidimensional minimum filter (`scipy.ndimage.minimum_filter` parity).

## Details

- `minimumFilter(input, size?, options?)` writes the window minimum, using an O(1)-amortized separable monotone deque for a rectangular `size` (default `3`) or a direct footprint walk for a `footprint` mask.
- Options: `mode` (default `'reflect'`), `cval`, per-axis `origin`, and `axes` (rectangular case only); `size` and `footprint` are mutually exclusive; a window with `NaN` yields `NaN`.

## Examples

### Basic Examples

```ts
minimumFilter([2, 7, 1, 8], 3); // => [2,1,1,1]
```

## See Also

[`maximumFilter`](maximumFilter.md) is the paired maximum, and [`minimumFilter1d`](minimumFilter1d.md) is the 1-D surface.
