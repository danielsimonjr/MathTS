# imclose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/strel-morph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/strel-morph.ts)

**Surfaces:** functions export

**Usage**

```ts
imclose(image: NDImage, se: StrelInput): NDImage
```

**See Also:** [`bwhitmiss`](../b-1/bwhitmiss.md) · [`imbothat`](imbothat.md) · [`imdilate`](imdilate.md) · [`imerode`](imerode.md) · [`imopen`](../i-4/imopen.md) · [`imtophat`](../i-5/imtophat.md)
<!-- END GENERATED -->

Closing: dilation followed by erosion (MATLAB `imclose`).

## Details

- `imclose(image, se)` runs [`imdilate`](imdilate.md) then [`imerode`](imerode.md) with the same element, filling background holes and gaps thinner than the element.
- Works on binary and grey images with any [`strel`](../s-v/strel.md)-style element; the closing never decreases the image.

## Examples

### Basic Examples

With the boundary reflecting the same pit, the closing lifts every pixel to the field value.

```ts
imclose(
  [
    [5, 5, 5],
    [5, 0, 5],
    [5, 5, 5],
  ],
  strel('square', 3)
); // => [[5,5,5],[5,5,5],[5,5,5]]
```

## See Also

[`imopen`](../i-4/imopen.md) is the dual, and [`imbothat`](imbothat.md) reads off what the closing added.
