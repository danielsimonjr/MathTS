# imkeepborder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imkeepborder(image: NDImage, options: BorderOptions = {}): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmax`](../i-3/imextendedmax.md) · [`imextendedmin`](imextendedmin.md) · [`imfill`](imfill.md) · [`imhmax`](imhmax.md) · [`imhmin`](imhmin.md) · [`imimposemin`](imimposemin.md) · [`imreconstruct`](imreconstruct.md)
<!-- END GENERATED -->

Keeps only the structures that touch the image border (MATLAB `imkeepborder`).

## Details

- `imkeepborder(image, options?)` returns the reconstruction of the image from its border elements, so interior structures drop to the surrounding level.
- `options` carries the border window: `conn` (`'maximal'`/`'minimal'`) and `origin`.

## Examples

### Basic Examples

A bright interior peak is erased; the border plateau is kept.

```ts
imkeepborder([
  [5, 5, 5],
  [5, 9, 5],
  [5, 5, 5],
]); // => [[5,5,5],[5,5,5],[5,5,5]]
```

## See Also

[`imclearborder`](../i-3/imclearborder.md) clears the border structures instead.
