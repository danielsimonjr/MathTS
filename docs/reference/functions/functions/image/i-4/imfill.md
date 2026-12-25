# imfill

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imfill(image: NDImage, locations: 'holes' | readonly (readonly number[])[] = 'holes', conn: ImageConnectivity = 'minimal'): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmax`](../i-3/imextendedmax.md) · [`imextendedmin`](imextendedmin.md) · [`imhmax`](imhmax.md) · [`imhmin`](imhmin.md) · [`imimposemin`](imimposemin.md) · [`imkeepborder`](imkeepborder.md) · [`imreconstruct`](imreconstruct.md)
<!-- END GENERATED -->

Fills image holes (`holes` mode) from the border, or fills up to given locations (MATLAB `imfill`).

## Details

- `imfill(image, locations?, conn?)` with `'holes'` fills every region of the image complement not connected to the border; a location array instead floods from those seeds.
- `conn` defaults to `'minimal'`; the input must be an ordered numeric image.

## Examples

### Basic Examples

The single interior pixel of a filled square is a hole and fills.

```ts
imfill(
  [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  'holes'
); // => [[1,1,1],[1,1,1],[1,1,1]]
```

## See Also

[`binaryFillHoles`](../b-1/binaryFillHoles.md) is the SciPy binary form, and [`imreconstruct`](imreconstruct.md) is the engine inside.
