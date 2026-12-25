# greyClosing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-grey.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-grey.ts)

**Surfaces:** functions export

**Usage**

```ts
greyClosing(input: NDImage, options: GreyMorphOptions): NDImage
```

**See Also:** [`greyDilation`](greyDilation.md) · [`greyErosion`](greyErosion.md) · [`greyOpening`](greyOpening.md) · [`morphologicalGradient`](../m/morphologicalGradient.md) · [`morphologicalLaplace`](../m/morphologicalLaplace.md)
<!-- END GENERATED -->

Greyscale closing: dilation followed by erosion (`scipy.ndimage.grey_closing`).

## Details

- `greyClosing(input, options)` fills dark features narrower than the neighborhood; the closing never decreases the image.
- Options: `size` or `footprint`, `structure`, `mode` (default `'reflect'`), `cval`, `origin`, and `axes`.

## Examples

### Basic Examples

A one-element pit is filled.

```ts
greyClosing([8, 1, 8, 1, 8], { size: 3, mode: 'constant', cval: 0 }); // => [0,8,8,8,0]
```

## See Also

[`greyOpening`](greyOpening.md) is the dual, and [`imclose`](../i-3/imclose.md) is the MATLAB surface.
