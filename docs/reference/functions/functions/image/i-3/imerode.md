# imerode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/strel-morph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/strel-morph.ts)

**Surfaces:** functions export

**Usage**

```ts
imerode(image: NDImage, se: StrelInput): NDImage
```

**See Also:** [`bwhitmiss`](../b-1/bwhitmiss.md) · [`imbothat`](imbothat.md) · [`imclose`](imclose.md) · [`imdilate`](imdilate.md) · [`imopen`](../i-4/imopen.md) · [`imtophat`](../i-5/imtophat.md)
<!-- END GENERATED -->

Erodes an image with a structuring element (MATLAB `imerode`).

## Details

- `imerode(image, se)` takes the minimum of the element's window for grey images and the AND of the window for binary ones; a non-flat element (`offsetstrel`) subtracts its height from the result.
- `se` is a [`strel`](../s-v/strel.md) object, an `offsetstrel` object, or a raw `0`/`1` array.
- `NaN` pixels propagate; the output keeps the input's shape and rank.

## Examples

### Basic Examples

A thin plus shrinks to nothing under the full square.

```ts
imerode(
  [
    [0, 1, 0],
    [1, 1, 1],
    [0, 1, 0],
  ],
  strel('square', 3)
); // => [[0,0,0],[0,0,0],[0,0,0]]
```

### Scope

Grey erosion takes the window minimum (reflect boundary).

```ts
imerode(
  [
    [2, 4, 6],
    [8, 10, 12],
  ],
  strel('square', 3)
); // => [[2,2,4],[2,2,4]]
```

## See Also

[`imdilate`](imdilate.md) is the paired maximum-operation, and [`strel`](../s-v/strel.md) builds the element.
