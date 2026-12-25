# imapplymatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
imapplymatrix(M: Image2D, image: Image3D | Image2D, C: number | readonly number[] = 0, options: ImageArithmeticOptions = {}): Image3D | Image2D | number[]
```

**See Also:** [`imabsdiff`](../i-1/imabsdiff.md) · [`imadd`](../i-1/imadd.md) · [`imcomplement`](imcomplement.md) · [`imdivide`](imdivide.md) · [`imlincomb`](../i-4/imlincomb.md) · [`immultiply`](../i-4/immultiply.md) · [`imsubtract`](../i-5/imsubtract.md) · [`intlut`](../i-5/intlut.md)
<!-- END GENERATED -->

Applies a linear channel transformation `M * X + C` to a multi-channel image (MATLAB `imapplymatrix`).

## Details

- `imapplymatrix(M, image, C?, options?)` treats the last axis of `image` as channels, requires `M` to be `Q x P` with `P` the channel count, and computes per pixel `sum_c M[q][c] * X[c] + C[q]`.
- `C` is a scalar applied to every output channel, or a length-`Q` per-channel vector (default `0`).
- With `Q = 1` the result collapses to a 2-D image (`H x W`); otherwise it is an `H x W x Q` multi-channel image. A 2-D `N x P` pixel-matrix input returns a vector or an `N x Q` matrix.
- `options.dtype` rounds and saturates the output (default `'float64'`, no clipping); a channel-count mismatch throws.

## Examples

### Basic Examples

Luma weights collapse RGB to one plane.

```ts
imapplymatrix(
  [[0.299, 0.587, 0.114]],
  [
    [
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255],
      [255, 255, 0],
    ],
  ]
); // => [[76.24499999999999,149.685,29.07,225.93]]
```

### Scope

A `3 x 3` matrix keeps three channels and adds a per-channel bias.

```ts
imapplymatrix(
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  [[[10, 20, 30]]],
  [1, 2, 3]
); // => [[[11,22,33]]]
```

## See Also

[`rgbToGray`](../r/rgbToGray.md) is the fixed luma special case, and color-space conversions like [`rgbToHsv`](../r/rgbToHsv.md) apply nonlinear channel maps.
