# colgrad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/template-gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/template-gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
colgrad(image: Image2D, options: PixelGradientOptions = {}): Image2D
```

**See Also:** [`canny`](canny.md) · [`compgrad`](compgrad.md) · [`freichen`](../f/freichen.md) · [`kirsch`](../k-l/kirsch.md) · [`roberts`](../r/roberts.md) · [`robinson3`](../r/robinson3.md) · [`robinson5`](../r/robinson5.md) · [`rowgrad`](../r/rowgrad.md)
<!-- END GENERATED -->

Pixel difference along the column index, the horizontal intensity change (Mathcad `colgrad`).

## Details

- `colgrad(image, options?)` computes `f(r, c) - f(r, c - 1)` with `difference: 'backward'` (default) or `(f(r, c+1) - f(r, c-1)) / 2` with `'central'`.
- The boundary follows `options.mode` (default `'nearest'`; `'constant'` uses `options.cval`).
- The output is signed and has the image size.

## Examples

### Basic Examples

```ts
colgrad([
  [0, 2],
  [0, 2],
]); // => [[0,2],[0,2]]
```

## See Also

[`rowgrad`](../r/rowgrad.md) is the vertical counterpart, and [`sobel`](../s-v/sobel.md) is the smoothed 3x3 form.
