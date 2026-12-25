# compgrad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/template-gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/template-gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
compgrad(image: Image2D, options: TemplateGradientOptions = {}): Image2D
```

**See Also:** [`canny`](canny.md) · [`colgrad`](colgrad.md) · [`freichen`](../f/freichen.md) · [`kirsch`](../k-l/kirsch.md) · [`roberts`](../r/roberts.md) · [`robinson3`](../r/robinson3.md) · [`robinson5`](../r/robinson5.md) · [`rowgrad`](../r/rowgrad.md)
<!-- END GENERATED -->

Prewitt compass gradient (Mathcad `compgrad`): the largest response of the mask `[[1, 1, -1], [1, -2, -1], [1, 1, -1]]` over its eight compass rotations.

## Details

- `compgrad(image, options?)` correlates the mask over its eight 45-degree rotations and keeps the largest response per pixel; `normalize: true` divides by the positive mask sum `5`.
- The boundary follows `options.mode` (default `'nearest'`; `'constant'` uses `options.cval`).
- The output can be negative; on a vertical strip the response is the strip's contrast.

## Examples

### Basic Examples

```ts
compgrad(
  [
    [0, 0, 1],
    [0, 0, 1],
    [0, 0, 1],
  ],
  { cval: 0, mode: 'constant' }
); // => [[0,2,-1],[0,3,0],[0,2,-1]]
```

## See Also

[`kirsch`](../k-l/kirsch.md) and [`robinson3`](../r/robinson3.md) rotate more classical masks the same way.
