# imresize3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/resize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/resize.ts)

**Surfaces:** functions export

**Usage**

```ts
imresize3(volume: Image3D, size: number | readonly [number, number, number], options: ResizeOptions = {}): Image3D
```

**See Also:** [`impyramid`](../i-4/impyramid.md) · [`imresize`](imresize.md)
<!-- END GENERATED -->

Resizes a 3-D volume by scale or to a target size (MATLAB `imresize3`).

## Details

- `imresize3(volume, size, options?)` maps the three spatial axes to `size` (a scale number or a `[depth, rows, cols]` triple) with `options.method` interpolation and `options.padding`.
- The input must be a 3-D volume.

## Examples

### Basic Examples

Scale 1 stays the identity.

```ts
imresize3(
  [
    [
      [1, 2],
      [3, 4],
    ],
  ],
  [1, 1, 2]
); // => [[[2,3]]]
```

## See Also

[`imresize`](imresize.md) resizes images, and [`ndZoom`](../n-q/ndZoom.md) is the SciPy surface.
