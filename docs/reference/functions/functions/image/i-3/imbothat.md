# imbothat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/strel-morph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/strel-morph.ts)

**Surfaces:** functions export

**Usage**

```ts
imbothat(image: NDImage, se: StrelInput): NDImage
```

**See Also:** [`bwhitmiss`](../b-1/bwhitmiss.md) · [`imclose`](imclose.md) · [`imdilate`](imdilate.md) · [`imerode`](imerode.md) · [`imopen`](../i-4/imopen.md) · [`imtophat`](../i-5/imtophat.md)
<!-- END GENERATED -->

Bottom-hat: the closing minus the image (MATLAB `imbothat`).

## Details

- `imbothat(image, se)` computes `imclose(image, se) - image`, keeping dark features thinner than the element; the result is never negative.

## Examples

### Basic Examples

A dark pit of one pixel stands out by its full depth.

```ts
imbothat(
  [
    [5, 5, 5],
    [5, 0, 5],
    [5, 5, 5],
  ],
  strel('square', 3)
); // => [[0,0,0],[0,5,0],[0,0,0]]
```

## See Also

[`imtophat`](../i-5/imtophat.md) is the bright-feature dual, and [`blackTophat`](../b-1/blackTophat.md) is the SciPy N-D form.
