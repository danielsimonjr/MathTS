# imresize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/resize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/resize.ts)

**Surfaces:** functions export

**Usage**

```ts
imresize(image: Image2D, size: number | readonly [number, number], options?: ResizeOptions): Image2D
imresize(image: Image3D, size: number | readonly [number, number], options?: ResizeOptions): Image3D
imresize(image: Image2D | Image3D, size: number | readonly [number, number], options: ResizeOptions = {}): NDImage
```

**See Also:** [`impyramid`](../i-4/impyramid.md) · [`imresize3`](imresize3.md)
<!-- END GENERATED -->

Resizes a 2-D or color image by scale or to a target size (MATLAB `imresize`).

## Details

- `imresize(image, size, options?)` maps the spatial axes to `size` (a scale number or a `[rows, cols]` pair) with `options.method` interpolation and a boundary `padding`.
- Colour images resize the spatial axes only; a 1 scale returns the input.

## Examples

### Basic Examples

Scale 1 is the identity.

```ts
imresize(
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => [[1,2],[3,4]]
```

### Scope

Scale 2 upsampled by the default interpolation.

```ts
imresize(
  [
    [1, 2],
    [3, 4],
  ],
  2
); // => [[0.71875,1.015625,1.609375,1.90625],[1.3125,1.609375,2.203125,2.5],[2.5,2.796875,3.390625,3.6875],[3.09375,3.390625,3.984375,4.28125]]
```

## See Also

[`imresize3`](imresize3.md) resizes volumes, [`impyramid`](../i-4/impyramid.md) halves or doubles with a pyramid step, and [`ndZoom`](../n-q/ndZoom.md) is the SciPy surface.
