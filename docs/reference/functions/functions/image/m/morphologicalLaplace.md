# morphologicalLaplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-grey.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-grey.ts)

**Surfaces:** functions export

**Usage**

```ts
morphologicalLaplace(input: NDImage, options: GreyMorphOptions): NDImage
```

**See Also:** [`greyClosing`](../g/greyClosing.md) · [`greyDilation`](../g/greyDilation.md) · [`greyErosion`](../g/greyErosion.md) · [`greyOpening`](../g/greyOpening.md) · [`morphologicalGradient`](morphologicalGradient.md)
<!-- END GENERATED -->

Morphological Laplace operator: `dilation + erosion - 2 * input` (`scipy.ndimage.morphological_laplace`).

## Details

- `morphologicalLaplace(input, options)` writes `dilate + erode - 2 * input`, which signals a bright peak as strongly negative and a dark pit as strongly positive.
- Options: `size` or `footprint`, `structure`, `mode` (default `'reflect'`), `cval`, `origin`, and `axes`.

## Examples

### Basic Examples

```ts
morphologicalLaplace([1, 2, 9, 2, 1], { size: 3, mode: 'constant', cval: 0 }); // => [0,6,-7,6,0]
```

## See Also

[`morphologicalGradient`](morphologicalGradient.md) is the first-order form.
