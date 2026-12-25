# rangefilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/local-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/local-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
rangefilt(image: Image2D, nhood: Image2D = ones2D(3, 3)): Image2D
```

**See Also:** [`entropyfilt`](../d-e/entropyfilt.md) · [`nlfilter`](../n-q/nlfilter.md) · [`roifilt2`](roifilt2.md) · [`stdfilt`](../s-v/stdfilt.md) · [`wiener2`](../w-y/wiener2.md)
<!-- END GENERATED -->

Local range (`max - min`) within a neighborhood (MATLAB `rangefilt`).

## Details

- `rangefilt(image, nhood?)` writes `max - min` over each nonzero entry of `nhood` (default the 3x3 all-ones), with symmetric boundary padding.
- A `NaN` inside the window yields `NaN`; the neighborhood mask must contain at least one nonzero entry.

## Examples

### Basic Examples

Every window of this 2x2 contains both `0` and `7` under the reflect boundary.

```ts
rangefilt([
  [0, 0],
  [0, 7],
]); // => [[7,7],[7,7]]
```

## See Also

[`stdfilt`](../s-v/stdfilt.md) is the local standard deviation, and [`grayDilate`](../g/grayDilate.md) plus [`grayErode`](../g/grayErode.md) split the range into its two parts.
