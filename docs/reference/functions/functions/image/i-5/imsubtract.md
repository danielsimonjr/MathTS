# imsubtract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
imsubtract(a: number, b: number, options?: ImageArithmeticOptions): number
imsubtract(a: NDImage, b: NDImage | number, options?: ImageArithmeticOptions): NDImage
imsubtract(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage
imsubtract(a: number | NDImage, b: number | NDImage, options: ImageArithmeticOptions = {}): number | NDImage
```

**See Also:** [`imabsdiff`](../i-1/imabsdiff.md) · [`imadd`](../i-1/imadd.md) · [`imapplymatrix`](../i-3/imapplymatrix.md) · [`imcomplement`](../i-3/imcomplement.md) · [`imdivide`](../i-3/imdivide.md) · [`imlincomb`](../i-4/imlincomb.md) · [`immultiply`](../i-4/immultiply.md) · [`intlut`](intlut.md)
<!-- END GENERATED -->

Subtracts two images (or a scalar from an image) elementwise (MATLAB `imsubtract`).

## Details

- `imsubtract(a, b, options?)` computes `a - b`; scalars and same-shape N-D arrays mix freely, and two scalars return a scalar.
- The default dtype `'float64'` keeps negative values; an integer `options.dtype` rounds and saturates, so `'uint8'` clamps negatives to `0`.
- Mismatched array shapes throw.

## Examples

### Basic Examples

```ts
imsubtract(
  [
    [10, 20],
    [30, 40],
  ],
  [
    [1, 2],
    [3, 4],
  ]
); // => [[9,18],[27,36]]
```

### Options

With `dtype: 'uint8'` negative differences clamp at `0`.

```ts
imsubtract([[1, 10]], [[5, 3]], { dtype: 'uint8' }); // => [[0,7]]
```

## See Also

[`imadd`](../i-1/imadd.md) is the inverse-direction add, and [`imabsdiff`](../i-1/imabsdiff.md) gives `|a - b|` without sign.
