# canny

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/template-gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/template-gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
canny(image: Image2D, options: CannyOptions = {}): Image2D
```

**See Also:** [`colgrad`](colgrad.md) · [`compgrad`](compgrad.md) · [`freichen`](../f/freichen.md) · [`kirsch`](../k-l/kirsch.md) · [`roberts`](../r/roberts.md) · [`robinson3`](../r/robinson3.md) · [`robinson5`](../r/robinson5.md) · [`rowgrad`](../r/rowgrad.md)
<!-- END GENERATED -->

Canny edge detector with explicit thresholds (Mathcad `canny`).

## Details

- `canny(image, options?)` smooths with a Gaussian (`sigma`, default 1), takes the Sobel gradient, keeps local maxima along the gradient direction (interpolated NMS), and hysteresis-links pixels at or above `low` to pixels at or above `high`.
- Options: `sigma` (`> 0`), `low`/`high` thresholds (`0 <= low <= high`; defaults `0.1`/`0.2`), `mode` (default `'nearest'`).
- The one-pixel image frame is never an edge; `NaN` input throws; the output is binary `0`/`1` with the image size.
- [`edgeDetect`](../d-e/edgeDetect.md) is the variant that picks thresholds automatically.

## Examples

### Basic Examples

A 2x2 bright square is traced as four pixels of the interior border.

```ts
canny(
  [
    [0, 0, 0, 0],
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [0, 0, 0, 0],
  ],
  { sigma: 0.5, low: 0.05, high: 0.1 }
); // => [[0,0,0,0],[0,1,1,0],[0,1,1,0],[0,0,0,0]]
```

## See Also

[`edgeDetect`](../d-e/edgeDetect.md) picks thresholds automatically, and [`sobel`](../s-v/sobel.md) gives the raw gradient.
