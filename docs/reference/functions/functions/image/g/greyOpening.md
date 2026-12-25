# greyOpening

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-grey.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-grey.ts)

**Surfaces:** functions export

**Usage**

```ts
greyOpening(input: NDImage, options: GreyMorphOptions): NDImage
```

**See Also:** [`greyClosing`](greyClosing.md) · [`greyDilation`](greyDilation.md) · [`greyErosion`](greyErosion.md) · [`morphologicalGradient`](../m/morphologicalGradient.md) · [`morphologicalLaplace`](../m/morphologicalLaplace.md)
<!-- END GENERATED -->

Greyscale opening: erosion followed by dilation (`scipy.ndimage.grey_opening`).

## Details

- `greyOpening(input, options)` removes bright features narrower than the neighborhood; the opening never increases the image.
- Options: `size` or `footprint`, `structure`, `mode` (default `'reflect'`), `cval`, `origin`, and `axes`.

## Examples

### Basic Examples

A one-element peak is clipped.

```ts
greyOpening([1, 2, 9, 2, 1], { size: 3, mode: 'constant', cval: 0 }); // => [1,2,2,2,1]
```

## See Also

[`greyClosing`](greyClosing.md) is the dual, and [`imopen`](../i-4/imopen.md) is the MATLAB surface.
