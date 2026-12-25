# roberts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/template-gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/template-gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
roberts(image: Image2D, options: TemplateGradientOptions = {}): Image2D
```

**See Also:** [`canny`](../c/canny.md) · [`colgrad`](../c/colgrad.md) · [`compgrad`](../c/compgrad.md) · [`freichen`](../f/freichen.md) · [`kirsch`](../k-l/kirsch.md) · [`robinson3`](robinson3.md) · [`robinson5`](robinson5.md) · [`rowgrad`](rowgrad.md)
<!-- END GENERATED -->

Roberts cross gradient magnitude (Mathcad `roberts`).

## Details

- `roberts(image, options?)` computes `sqrt((f(r,c) - f(r+1,c+1))^2 + (f(r,c+1) - f(r+1,c))^2)` from the two diagonal masks.
- `normalize: true` divides by `sqrt(2)`, so a unit step responds 1; the boundary follows `options.mode` (default `'nearest'`).
- The output has the image size and is never negative.

## Examples

### Basic Examples

On a diagonal step the magnitude is `sqrt(18)` at the two off-centre corners — the printed values below.

```ts
roberts([
  [0, 0],
  [0, 3],
]); // => [[3,4.242640687119286],[4.242640687119286,0]]
```

### Options

Normalized so a unit step reads 1.

```ts
roberts(
  [
    [0, 0],
    [0, 3],
  ],
  { normalize: true }
); // => [[2.121320343559643,3],[3,0]]
```

## See Also

[`freichen`](../f/freichen.md) is the isotropic 3x3 upgrade, and [`compgrad`](../c/compgrad.md) is a compass alternative.
