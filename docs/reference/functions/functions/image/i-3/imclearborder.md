# imclearborder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imclearborder(image: NDImage, options: BorderOptions = {}): NDImage
```

**See Also:** [`imextendedmax`](imextendedmax.md) · [`imextendedmin`](../i-4/imextendedmin.md) · [`imfill`](../i-4/imfill.md) · [`imhmax`](../i-4/imhmax.md) · [`imhmin`](../i-4/imhmin.md) · [`imimposemin`](../i-4/imimposemin.md) · [`imkeepborder`](../i-4/imkeepborder.md) · [`imreconstruct`](../i-4/imreconstruct.md)
<!-- END GENERATED -->

Clears the structures that touch the image border (MATLAB `imclearborder`).

## Details

- `imclearborder(image, options?)` subtracts the reconstruction of the image from its border elements, zeroing every bright structure connected to the border and leaving darker structures untouched.
- `options` carries the border window: `conn` (`'maximal'`/`'minimal'`) and `origin`.

## Examples

### Basic Examples

Only the border-connected `5`s are cleared to 0; the isolated `9` stays but drops by the reconstruction level.

```ts
imclearborder([
  [5, 5, 5],
  [5, 9, 5],
  [5, 5, 5],
]); // => [[0,0,0],[0,4,0],[0,0,0]]
```

## See Also

[`imkeepborder`](../i-4/imkeepborder.md) keeps the border structures instead of clearing them.
