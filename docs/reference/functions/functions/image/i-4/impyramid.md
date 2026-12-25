# impyramid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/resize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/resize.ts)

**Surfaces:** functions export

**Usage**

```ts
impyramid(image: Image2D, direction: 'reduce' | 'expand'): Image2D
impyramid(image: Image3D, direction: 'reduce' | 'expand'): Image3D
impyramid(image: Image2D | Image3D, direction: 'reduce' | 'expand'): NDImage
```

**See Also:** [`imresize`](../i-5/imresize.md) · [`imresize3`](../i-5/imresize3.md)
<!-- END GENERATED -->

One Gaussian-pyramid step down or up (MATLAB `impyramid`).

## Details

- `impyramid(image, direction)` with `'reduce'` halves each spatial axis with the Burt-Adelson 5-tap kernel; `'expand'` upsamples to roughly double (ceil of one less than the doubled size).
- Only 2-D images and colour images work; an empty image throws.

## Examples

### Basic Examples

Reduce a 2x2 to one row.

```ts
impyramid(
  [
    [1, 2],
    [3, 4],
  ],
  'reduce'
).length; // => 1
```

### Scope

Expand to the doubled-plus-one size.

```ts
impyramid(
  [
    [1, 2],
    [3, 4],
  ],
  'expand'
).length; // => 3
```

## See Also

[`imresize`](../i-5/imresize.md) resizes to any target, and [`locallapfilt`](../k-l/locallapfilt.md) builds full pyramids internally.
