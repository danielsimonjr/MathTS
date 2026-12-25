# imdilate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/strel-morph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/strel-morph.ts)

**Surfaces:** functions export

**Usage**

```ts
imdilate(image: NDImage, se: StrelInput): NDImage
```

**See Also:** [`bwhitmiss`](../b-1/bwhitmiss.md) · [`imbothat`](imbothat.md) · [`imclose`](imclose.md) · [`imerode`](imerode.md) · [`imopen`](../i-4/imopen.md) · [`imtophat`](../i-5/imtophat.md)
<!-- END GENERATED -->

Dilates an image with a structuring element (MATLAB `imdilate`).

## Details

- `imdilate(image, se)` takes the maximum of the element's window for grey images and the OR of the window for binary ones; a non-flat element (`offsetstrel`) adds its height to the result.
- `se` is a [`strel`](../s-v/strel.md) object, an `offsetstrel` object, or a raw `0`/`1` array.
- `NaN` pixels propagate; the output keeps the input's shape and rank.

## Examples

### Basic Examples

A single pixel grows to the full 3x3 square.

```ts
imdilate(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  strel('square', 3)
); // => [[1,1,1],[1,1,1],[1,1,1]]
```

### Scope

Grey dilation takes the window maximum (reflect boundary).

```ts
imdilate(
  [
    [2, 4, 6],
    [8, 10, 12],
  ],
  strel('square', 3)
); // => [[10,12,12],[10,12,12]]
```

## See Also

[`imerode`](imerode.md) is the paired minimum-operation, and [`strel`](../s-v/strel.md) builds the element.
