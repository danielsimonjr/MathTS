# imtophat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/strel-morph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/strel-morph.ts)

**Surfaces:** functions export

**Usage**

```ts
imtophat(image: NDImage, se: StrelInput): NDImage
```

**See Also:** [`bwhitmiss`](../b-1/bwhitmiss.md) · [`imbothat`](../i-3/imbothat.md) · [`imclose`](../i-3/imclose.md) · [`imdilate`](../i-3/imdilate.md) · [`imerode`](../i-3/imerode.md) · [`imopen`](../i-4/imopen.md)
<!-- END GENERATED -->

Top-hat: the image minus its opening (MATLAB `imtophat`).

## Details

- `imtophat(image, se)` computes `image - imopen(image, se)`, keeping bright features thinner than the element; the result is never negative.

## Examples

### Basic Examples

A bright peak of one pixel stands out by its full height.

```ts
imtophat(
  [
    [5, 5, 5],
    [5, 9, 5],
    [5, 5, 5],
  ],
  strel('square', 3)
); // => [[0,0,0],[0,4,0],[0,0,0]]
```

## See Also

[`imbothat`](../i-3/imbothat.md) is the dark-feature dual, and [`whiteTophat`](../w-y/whiteTophat.md) is the SciPy N-D form.
