# greyErosion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-grey.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-grey.ts)

**Surfaces:** functions export

**Usage**

```ts
greyErosion(input: NDImage, options: GreyMorphOptions): NDImage
```

**See Also:** [`greyClosing`](greyClosing.md) · [`greyDilation`](greyDilation.md) · [`greyOpening`](greyOpening.md) · [`morphologicalGradient`](../m/morphologicalGradient.md) · [`morphologicalLaplace`](../m/morphologicalLaplace.md)
<!-- END GENERATED -->

Greyscale erosion: the minimum of the window over the neighborhood (`scipy.ndimage.grey_erosion`).

## Details

- `greyErosion(input, options)` takes the minimum over the neighborhood, minus `structure` heights when a heighted element is given.
- Options: `size` or `footprint`, `structure`, `mode` (default `'reflect'`), `cval`, `origin`, and `axes`; `NaN` propagates.

## Examples

### Basic Examples

With a high `'constant'` fill the border does not pull the minimum down.

```ts
greyErosion([3, 1, 4, 1, 5], { size: 3, mode: 'constant', cval: 9 }); // => [1,1,1,1,1]
```

## See Also

[`greyDilation`](greyDilation.md) is the paired maximum, and [`imerode`](../i-3/imerode.md) is the MATLAB surface.
