# imopen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/strel-morph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/strel-morph.ts)

**Surfaces:** functions export

**Usage**

```ts
imopen(image: NDImage, se: StrelInput): NDImage
```

**See Also:** [`bwhitmiss`](../b-1/bwhitmiss.md) · [`imbothat`](../i-3/imbothat.md) · [`imclose`](../i-3/imclose.md) · [`imdilate`](../i-3/imdilate.md) · [`imerode`](../i-3/imerode.md) · [`imtophat`](../i-5/imtophat.md)
<!-- END GENERATED -->

Opening: erosion followed by dilation (MATLAB `imopen`).

## Details

- `imopen(image, se)` runs [`imerode`](../i-3/imerode.md) then [`imdilate`](../i-3/imdilate.md) with the same element, removing foreground features thinner than the element.
- Works on binary and grey images with any [`strel`](../s-v/strel.md)-style element; the opening never increases the image.

## Examples

### Basic Examples

Under a full 3x3 square on this small image the reflect boundary lets the grey opening drop every pixel to 0 (every window meets the pit).

```ts
imopen(
  [
    [5, 5, 5],
    [5, 0, 5],
    [5, 5, 5],
  ],
  strel('square', 3)
); // => [[0,0,0],[0,0,0],[0,0,0]]
```

## See Also

[`imclose`](../i-3/imclose.md) is the dual, and [`imtophat`](../i-5/imtophat.md) reads off what the opening removed.
