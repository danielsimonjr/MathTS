# imextendedmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imextendedmax(image: NDImage, h: number, conn?: ImageConnectivity): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmin`](imextendedmin.md) · [`imfill`](imfill.md) · [`imhmax`](imhmax.md) · [`imhmin`](imhmin.md) · [`imimposemin`](imimposemin.md) · [`imkeepborder`](imkeepborder.md) · [`imreconstruct`](../i-5/imreconstruct.md)
<!-- END GENERATED -->

Extended maxima: the regional maxima of the h-maxima transform (MATLAB `imextendedmax`).

## Details

- `imextendedmax(image, h, conn?)` marks every plateau that survives [`imhmax`](imhmax.md) with depth `h` — maxima at least `h` deep above a non-maximum neighbor.
- `h` must be non-negative; `conn` defaults to `'maximal'`.

## Examples

### Basic Examples

Shallow maxima merge into their deeper neighbours.

```ts
imextendedmax(
  [
    [0, 3, 0],
    [1, 0, 1],
  ],
  2
); // => [[0,1,0],[1,0,1]]
```

## See Also

[`imextendedmin`](imextendedmin.md) is the dual, and [`imhmax`](imhmax.md) is the transform inside.
