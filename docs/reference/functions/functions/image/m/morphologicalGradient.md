# morphologicalGradient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-grey.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-grey.ts)

**Surfaces:** functions export

**Usage**

```ts
morphologicalGradient(input: NDImage, options: GreyMorphOptions): NDImage
```

**See Also:** [`greyClosing`](../g/greyClosing.md) · [`greyDilation`](../g/greyDilation.md) · [`greyErosion`](../g/greyErosion.md) · [`greyOpening`](../g/greyOpening.md) · [`morphologicalLaplace`](morphologicalLaplace.md)
<!-- END GENERATED -->

Morphological gradient: dilation minus erosion (`scipy.ndimage.morphological_gradient`).

## Details

- `morphologicalGradient(input, options)` writes `greyDilation - greyErosion` over the same neighborhood, so flat regions read 0 and windows that contain an edge read the local contrast.
- Options: `size` or `footprint`, `structure`, `mode` (default `'reflect'`), `cval`, `origin`, and `axes`.

## Examples

### Basic Examples

```ts
morphologicalGradient([0, 0, 5, 0, 0], { size: 3, mode: 'constant', cval: 0 }); // => [0,5,5,5,0]
```

## See Also

[`morphologicalLaplace`](morphologicalLaplace.md) is the second-difference form, and [`ndLaplace`](../n-q/ndLaplace.md) is the linear analogue.
