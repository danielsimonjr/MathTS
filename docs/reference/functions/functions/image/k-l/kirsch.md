# kirsch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/template-gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/template-gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
kirsch(image: Image2D, options: TemplateGradientOptions = {}): Image2D
```

**See Also:** [`canny`](../c/canny.md) · [`colgrad`](../c/colgrad.md) · [`compgrad`](../c/compgrad.md) · [`freichen`](../f/freichen.md) · [`roberts`](../r/roberts.md) · [`robinson3`](../r/robinson3.md) · [`robinson5`](../r/robinson5.md) · [`rowgrad`](../r/rowgrad.md)
<!-- END GENERATED -->

Kirsch compass gradient (Mathcad `kirsch`): the largest response of the mask `[[5, -3, -3], [5, 0, -3], [5, -3, -3]]` over its eight compass rotations.

## Details

- `kirsch(image, options?)` correlates the mask over its eight 45-degree rotations and keeps the largest response per pixel; `normalize: true` divides by the positive mask sum `15`.
- The boundary follows `options.mode` (default `'nearest'`; `'constant'` uses `options.cval`).
- The output can be negative on unlit borders (the rotation maximization keeps the max over signed responses).

## Examples

### Basic Examples

```ts
kirsch(
  [
    [0, 0, 1],
    [0, 0, 1],
    [0, 0, 1],
  ],
  { cval: 0, mode: 'constant' }
); // => [[0,10,5],[0,15,2],[0,10,5]]
```

## See Also

[`compgrad`](../c/compgrad.md) is the Prewitt compass, and [`robinson5`](../r/robinson5.md) is the five-level version.
