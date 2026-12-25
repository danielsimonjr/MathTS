# imdivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
imdivide(a: number, b: number, options?: ImageArithmeticOptions): number
imdivide(a: NDImage, b: NDImage | number, options?: ImageArithmeticOptions): NDImage
imdivide(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage
imdivide(a: number | NDImage, b: number | NDImage, options: ImageArithmeticOptions = {}): number | NDImage
```

**See Also:** [`imabsdiff`](../i-1/imabsdiff.md) · [`imadd`](../i-1/imadd.md) · [`imapplymatrix`](imapplymatrix.md) · [`imcomplement`](imcomplement.md) · [`imlincomb`](../i-4/imlincomb.md) · [`immultiply`](../i-4/immultiply.md) · [`imsubtract`](../i-5/imsubtract.md) · [`intlut`](../i-5/intlut.md)
<!-- END GENERATED -->

Divides two images (or divides an image by a scalar) elementwise (MATLAB `imdivide`).

## Details

- `imdivide(a, b, options?)` computes `a / b`; scalars and same-shape N-D arrays mix, and two scalars return a scalar.
- With an integer `options.dtype`, division by zero saturates (`x/0` to the dtype maximum, `-x/0` to the minimum, and `0/0` to `0`); with the default `'float64'` the IEEE result (`Infinity`, `NaN`) is returned unclipped.
- Mismatched array shapes throw.

## Examples

### Basic Examples

```ts
imdivide(
  [
    [10, 20],
    [30, 40],
  ],
  [
    [2, 4],
    [6, 8],
  ]
); // => [[5,5],[5,5]]
```

### Options

Under `dtype: 'uint8'` the zero-divisor results saturate instead of staying non-finite.

```ts
imdivide([[10, 0]], [[0, 0]], { dtype: 'uint8' }); // => [[255,0]]
```

## See Also

[`immultiply`](../i-4/immultiply.md) multiplies, and [`imabsdiff`](../i-1/imabsdiff.md) avoids division entirely for difference work.
