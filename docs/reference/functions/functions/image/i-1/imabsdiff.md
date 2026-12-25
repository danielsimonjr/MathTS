# imabsdiff

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
imabsdiff(a: number, b: number, options?: ImageArithmeticOptions): number
imabsdiff(a: NDImage, b: NDImage | number, options?: ImageArithmeticOptions): NDImage
imabsdiff(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage
imabsdiff(a: number | NDImage, b: number | NDImage, options: ImageArithmeticOptions = {}): number | NDImage
```

**See Also:** [`imadd`](imadd.md) · [`imapplymatrix`](../i-3/imapplymatrix.md) · [`imcomplement`](../i-3/imcomplement.md) · [`imdivide`](../i-3/imdivide.md) · [`imlincomb`](../i-4/imlincomb.md) · [`immultiply`](../i-4/immultiply.md) · [`imsubtract`](../i-5/imsubtract.md) · [`intlut`](../i-5/intlut.md)
<!-- END GENERATED -->

Elementwise absolute difference of two images (MATLAB `imabsdiff`).

## Details

- `imabsdiff(a, b, options?)` computes `|a - b|`; scalars and same-shape N-D arrays mix freely, and the result is never negative even before saturation.
- The default dtype `'float64'` does no clipping; an integer `options.dtype` rounds and saturates to the dtype range.
- Mismatched array shapes throw.

## Examples

### Basic Examples

```ts
imabsdiff(
  [
    [10, 20],
    [30, 40],
  ],
  [
    [15, 15],
    [15, 15],
  ]
); // => [[5,5],[15,25]]
```

### Options

Under `dtype: 'uint8'` the absolute differences round and saturate.

```ts
imabsdiff([[10, 250]], [[15, 240]], { dtype: 'uint8' }); // => [[5,10]]
```

## See Also

[`imsubtract`](../i-5/imsubtract.md) keeps the sign (clamped by dtype).
