# imrotate3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/im-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/im-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
imrotate3(volume: Image3D, angle: number, axis: readonly [number, number, number], options: Imrotate3Options = {}): Image3D
```

**See Also:** [`imcrop`](../i-3/imcrop.md) · [`imcrop3`](../i-3/imcrop3.md) · [`imrotate`](imrotate.md) · [`imtranslate`](imtranslate.md)
<!-- END GENERATED -->

Rotates a volume about an arbitrary axis in degrees (MATLAB `imrotate3`).

## Details

- `imrotate3(volume, angle, axis, options?)` rotates by `angle` degrees around the direction `axis`; `options` carries the interpolation (`order`, default nearest) and `bbox` behaviour.
- The input must be a 3-D volume; the output keeps the volume size.

## Examples

### Basic Examples

A 90-degree rotation about the row axis.

```ts
imrotate3(
  [
    [
      [1, 2],
      [3, 4],
    ],
  ],
  90,
  [1, 0, 0]
); // => [[[1],[3]],[[2],[4]]]
```

## See Also

[`imrotate`](imrotate.md) rotates images in-plane, and [`ndRotate`](../n-q/ndRotate.md) is the SciPy surface.
