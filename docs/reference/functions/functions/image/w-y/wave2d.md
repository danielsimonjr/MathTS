# wave2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/wavelet-2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/wavelet-2d.ts)

**Surfaces:** functions export

**Usage**

```ts
wave2d(image: Image2D, n: number, options: Wave2dOptions = {}): number[][]
```

**See Also:** [`iwave2d`](../i-5/iwave2d.md) · [`wavescale`](wavescale.md)
<!-- END GENERATED -->

Forward 2-D discrete wavelet transform (Mathcad `wave2d`).

## Details

- `wave2d(image, n, options?)` applies `n` levels of the separable filter bank, splitting the image into one approximation block (top-left) and the detail blocks of each level.
- `options.wavelet` selects the bank (the Mathcad default wavelet); the transform requires image sides divisible by `2^n`.

## Examples

### Basic Examples

One level keeps the image shape.

```ts
wave2d(
  [
    [1, 2],
    [3, 4],
  ],
  1
).length; // => 2
```

### Properties & Relations

[`iwave2d`](../i-5/iwave2d.md) inverts the transform to float rounding.

```ts
iwave2d(
  wave2d(
    [
      [1, 2],
      [3, 4],
    ],
    1
  ),
  1
); // => [[1,2],[3,4]]
```

## See Also

[`wavescale`](wavescale.md) is the display form, and [`dct2`](../d-e/dct2.md) is the cosine alternative.
