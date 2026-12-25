# robinson3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/template-gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/template-gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
robinson3(image: Image2D, options: TemplateGradientOptions = {}): Image2D
```

**See Also:** [`canny`](../c/canny.md) · [`colgrad`](../c/colgrad.md) · [`compgrad`](../c/compgrad.md) · [`freichen`](../f/freichen.md) · [`kirsch`](../k-l/kirsch.md) · [`roberts`](roberts.md) · [`robinson5`](robinson5.md) · [`rowgrad`](rowgrad.md)
<!-- END GENERATED -->

Robinson three-level compass gradient (Mathcad `robinson3`): the largest response of the mask `[[1, 0, -1], [1, 0, -1], [1, 0, -1]]` over its eight compass rotations.

## Details

- `robinson3(image, options?)` correlates the mask over its eight 45-degree rotations and keeps the largest response per pixel; `normalize: true` divides by the positive mask sum `3`.
- The boundary follows `options.mode` (default `'nearest'`; `'constant'` uses `options.cval`).

## Examples

### Basic Examples

```ts
robinson3(
  [
    [0, 0, 1],
    [0, 0, 1],
    [0, 0, 1],
  ],
  { cval: 0, mode: 'constant' }
); // => [[0,2,1],[0,3,0],[0,2,1]]
```

## See Also

[`robinson5`](robinson5.md) weights the middle row more, and [`roberts`](../r/roberts.md) is the 2x2 diagonal form.
