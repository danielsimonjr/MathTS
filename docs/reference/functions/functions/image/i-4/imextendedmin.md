# imextendedmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imextendedmin(image: NDImage, h: number, conn: ImageConnectivity = 'maximal'): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmax`](../i-3/imextendedmax.md) · [`imfill`](imfill.md) · [`imhmax`](imhmax.md) · [`imhmin`](imhmin.md) · [`imimposemin`](imimposemin.md) · [`imkeepborder`](imkeepborder.md) · [`imreconstruct`](imreconstruct.md)
<!-- END GENERATED -->

Extended minima: the regional minima of the h-minima transform (MATLAB `imextendedmin`).

## Details

- `imextendedmin(image, h, conn?)` marks every plateau that survives [`imhmin`](../i-4/imhmin.md) with depth `h` — minima at least `h` deep below their surroundings.
- `h` must be non-negative; `conn` defaults to `'maximal'`.

## Examples

### Basic Examples

Shallow minima merge into their deeper neighbours.

```ts
imextendedmin(
  [
    [9, 3, 9],
    [5, 9, 5],
  ],
  4
); // => [[0,1,0],[1,0,1]]
```

## See Also

[`imextendedmax`](../i-3/imextendedmax.md) is the dual, and [`imhmin`](../i-4/imhmin.md) is the transform inside.
