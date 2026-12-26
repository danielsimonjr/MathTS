# imreconstruct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imreconstruct(marker: NDImage, mask: NDImage, conn?: ImageConnectivity): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmax`](../i-4/imextendedmax.md) · [`imextendedmin`](../i-4/imextendedmin.md) · [`imfill`](../i-4/imfill.md) · [`imhmax`](../i-4/imhmax.md) · [`imhmin`](../i-4/imhmin.md) · [`imimposemin`](../i-4/imimposemin.md) · [`imkeepborder`](../i-4/imkeepborder.md)
<!-- END GENERATED -->

Morphological reconstruction by dilation of a marker under a mask (MATLAB `imreconstruct`).

## Details

- `imreconstruct(marker, mask, conn?)` iterates geodesic dilation of `marker` constrained to `mask` until stable; the marker must be entrywise `<=` mask, otherwise it throws.
- `conn` is `'maximal'` (default, 8-connected in 2-D) or `'minimal'` (4-connected).
- The result has the mask's shape; shape mismatch throws.

## Examples

### Basic Examples

The seed 3 floods to everything reachable under the mask.

```ts
imreconstruct(
  [
    [0, 3, 0],
    [0, 0, 0],
  ],
  [
    [1, 3, 1],
    [1, 1, 1],
  ],
  'minimal'
); // => [[1,3,1],[1,1,1]]
```

## See Also

[`binaryPropagation`](../b-1/binaryPropagation.md) is the binary analogue, and [`imregionalmax`](imregionalmax.md) reads maxima off reconstructions.
