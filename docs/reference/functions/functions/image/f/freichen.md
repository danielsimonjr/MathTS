# freichen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/template-gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/template-gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
freichen(image: Image2D, options: TemplateGradientOptions = {}): Image2D
```

**See Also:** [`canny`](../c/canny.md) · [`colgrad`](../c/colgrad.md) · [`compgrad`](../c/compgrad.md) · [`kirsch`](../k-l/kirsch.md) · [`roberts`](../r/roberts.md) · [`robinson3`](../r/robinson3.md) · [`robinson5`](../r/robinson5.md) · [`rowgrad`](../r/rowgrad.md)
<!-- END GENERATED -->

Frei-Chen isotropic gradient magnitude (Mathcad `freichen`), masks `[[1, 0, -1], [sqrt2, 0, -sqrt2], [1, 0, -1]]` and its transpose.

## Details

- `freichen(image, options?)` correlates the two masks, takes the magnitude of the pair, and never applies normalization unless `normalize: true` divides by `2 + sqrt(2)`.
- The boundary follows `options.mode` (default `'nearest'`; `'constant'` uses `options.cval`).
- The output has the image size and is never negative.

## Examples

### Basic Examples

A single lit pixel lights its 3x3 neighbourhood except the corners of the unlit side.

```ts
freichen(
  [
    [0, 0, 0],
    [0, 0, 1],
    [0, 0, 0],
  ],
  { cval: 0, mode: 'constant' }
); // => [[0,1.4142135623730951,1.4142135623730951],[0,1.4142135623730951,0],[0,1.4142135623730951,1.4142135623730951]]
```

## See Also

[`roberts`](../r/roberts.md) is the 2x2 diagonal form, and [`sobel`](../s-v/sobel.md) the 3x3 smoothed form.
