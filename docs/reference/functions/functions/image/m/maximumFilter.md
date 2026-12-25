# maximumFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/minmax.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/minmax.ts)

**Surfaces:** functions export

**Usage**

```ts
maximumFilter(input: NDImage, sizeOrOptions?: number | readonly number[] | RankExtremumOptions, options?: RankExtremumOptions): NDImage
```

**See Also:** [`minimumFilter`](minimumFilter.md)
<!-- END GENERATED -->

Multidimensional maximum filter (`scipy.ndimage.maximum_filter` parity).

## Details

- `maximumFilter(input, size?, options?)` writes the window maximum, using an O(1)-amortized separable monotone deque for a rectangular `size` (default `3`) or a direct footprint walk for a `footprint` mask.
- Options: `mode` (default `'reflect'`), `cval`, per-axis `origin`, and `axes` (rectangular case only); `size` and `footprint` are mutually exclusive; a window with `NaN` yields `NaN`.

## Examples

### Basic Examples

```ts
maximumFilter([2, 7, 1, 8], 3); // => [7,7,8,8]
```

### Options

A two-corner footprint keeps the pixel and its diagonal successor.

```ts
maximumFilter(
  [
    [1, 2],
    [3, 4],
  ],
  {
    footprint: [
      [1, 0],
      [0, 1],
    ],
  }
); // => [[1,2],[3,4]]
```

## See Also

[`minimumFilter`](minimumFilter.md) is the paired minimum, and [`maximumFilter1d`](maximumFilter1d.md) is the 1-D surface.
