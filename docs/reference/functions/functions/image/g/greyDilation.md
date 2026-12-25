# greyDilation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-grey.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-grey.ts)

**Surfaces:** functions export

**Usage**

```ts
greyDilation(input: NDImage, options: GreyMorphOptions): NDImage
```

**See Also:** [`greyClosing`](greyClosing.md) · [`greyErosion`](greyErosion.md) · [`greyOpening`](greyOpening.md) · [`morphologicalGradient`](../m/morphologicalGradient.md) · [`morphologicalLaplace`](../m/morphologicalLaplace.md)
<!-- END GENERATED -->

Greyscale dilation: the maximum of the window over the reflected neighborhood (`scipy.ndimage.grey_dilation`).

## Details

- `greyDilation(input, options)` takes the maximum over the neighborhood, extended by `structure` heights (`input + height`) where a heighted element is given.
- Options: `size` or `footprint` (mutually exclusive), `structure` with heights, `mode` (default `'reflect'`), `cval`, `origin`, and `axes`; `NaN` propagates.

## Examples

### Basic Examples

```ts
greyDilation([3, 1, 4, 1, 5], { size: 3 }); // => [3,4,4,5,5]
```

## See Also

[`greyErosion`](greyErosion.md) is the paired minimum, and [`imdilate`](../i-3/imdilate.md) is the MATLAB surface for strel objects.
