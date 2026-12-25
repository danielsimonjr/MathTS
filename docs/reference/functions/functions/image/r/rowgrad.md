# rowgrad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/template-gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/template-gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
rowgrad(image: Image2D, options: PixelGradientOptions = {}): Image2D
```

**See Also:** [`canny`](../c/canny.md) · [`colgrad`](../c/colgrad.md) · [`compgrad`](../c/compgrad.md) · [`freichen`](../f/freichen.md) · [`kirsch`](../k-l/kirsch.md) · [`roberts`](roberts.md) · [`robinson3`](robinson3.md) · [`robinson5`](robinson5.md)
<!-- END GENERATED -->

Pixel difference along the row index, the vertical intensity change (Mathcad `rowgrad`).

## Details

- `rowgrad(image, options?)` computes `f(r, c) - f(r - 1, c)` with `difference: 'backward'` (default) or `(f(r+1, c) - f(r-1, c)) / 2` with `'central'`.
- The boundary follows `options.mode` (default `'nearest'`; `'constant'` uses `options.cval`).
- The output is signed and has the image size.

## Examples

### Basic Examples

```ts
rowgrad([
  [0, 0],
  [2, 2],
]); // => [[0,0],[2,2]]
```

### Options

On a single row the `'nearest'` boundary samples the same pixel on both sides, so the central difference is 0.

```ts
rowgrad([[0, 1, 3]], { difference: 'central' }); // => [[0,0,0]]
```

## See Also

[`colgrad`](../c/colgrad.md) is the horizontal counterpart.
