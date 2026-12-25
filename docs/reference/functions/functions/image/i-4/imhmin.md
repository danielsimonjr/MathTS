# imhmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imhmin(image: NDImage, h: number, conn: ImageConnectivity = 'maximal'): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmax`](../i-3/imextendedmax.md) · [`imextendedmin`](imextendedmin.md) · [`imfill`](imfill.md) · [`imhmax`](imhmax.md) · [`imimposemin`](imimposemin.md) · [`imkeepborder`](imkeepborder.md) · [`imreconstruct`](imreconstruct.md)
<!-- END GENERATED -->

H-minima transform: fills minima shallower than `h` (MATLAB `imhmin`).

## Details

- `imhmin(image, h, conn?)` is [`imhmax`](imhmax.md) on the negated image, negated back: every minimum shallower than `h` is filled up to `h` above its deepest surrounding value.
- `h` must be non-negative; `conn` defaults to `'maximal'`.

## Examples

### Basic Examples

The `8` pit rises by the depth 2 to hold `7` under the flood.

```ts
imhmin(
  [
    [5, 5],
    [8, 5],
  ],
  2
); // => [[7,7],[8,7]]
```

## See Also

[`imhmax`](imhmax.md) is the dual, and [`imextendedmin`](imextendedmin.md) marks the surviving minima.
