# stdfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/local-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/local-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
stdfilt(image: Image2D, nhood: Image2D = ones2D(3, 3)): Image2D
```

**See Also:** [`entropyfilt`](../d-e/entropyfilt.md) · [`nlfilter`](../n-q/nlfilter.md) · [`rangefilt`](../r/rangefilt.md) · [`roifilt2`](../r/roifilt2.md) · [`wiener2`](../w-y/wiener2.md)
<!-- END GENERATED -->

Local sample standard deviation within a neighborhood (MATLAB `stdfilt`).

## Details

- `stdfilt(image, nhood?)` writes the `N - 1`-denominator standard deviation of each nonzero neighborhood window (default 3x3 all-ones), with symmetric boundary padding; a single-entry neighborhood normalizes by 1.
- A `NaN` inside the window yields `NaN`.

## Examples

### Basic Examples

The step edge's lower-left corner samples a `0..7` window.

```ts
stdfilt([
  [0, 0],
  [0, 7],
]); // => [[2.3333333333333335,3.0867098629086893],[3.086709862908689,3.689323936863109]]
```

## See Also

[`rangefilt`](../r/rangefilt.md) is the simpler local range, and [`wiener2`](../w-y/wiener2.md) uses the same local statistics to denoise.
