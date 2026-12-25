# immultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
immultiply(a: number, b: number, options?: ImageArithmeticOptions): number
immultiply(a: NDImage, b: NDImage | number, options?: ImageArithmeticOptions): NDImage
immultiply(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage
immultiply(a: number | NDImage, b: number | NDImage, options: ImageArithmeticOptions = {}): number | NDImage
```

**See Also:** [`imabsdiff`](../i-1/imabsdiff.md) · [`imadd`](../i-1/imadd.md) · [`imapplymatrix`](../i-3/imapplymatrix.md) · [`imcomplement`](../i-3/imcomplement.md) · [`imdivide`](../i-3/imdivide.md) · [`imlincomb`](imlincomb.md) · [`imsubtract`](../i-5/imsubtract.md) · [`intlut`](../i-5/intlut.md)
<!-- END GENERATED -->

Multiplies two images (or scales an image) elementwise (MATLAB `immultiply`).

## Details

- `immultiply(a, b, options?)` computes `a * b` elementwise; scalars and same-shape N-D arrays mix, and two scalars return a scalar.
- The default dtype `'float64'` does no clipping; an integer `options.dtype` rounds half away from zero and saturates, so `uint8` products clip at `255`.
- Mismatched array shapes throw.

## Examples

### Basic Examples

```ts
immultiply(
  [
    [1, 2],
    [3, 4],
  ],
  2
); // => [[2,4],[6,8]]
```

### Options

```ts
immultiply([[100, 200]], [[3, 3]], { dtype: 'uint8' }); // => [[255,255]]
```

## See Also

[`imdivide`](../i-3/imdivide.md) is the reciprocal operation, and [`imlincomb`](../i-4/imlincomb.md) sums many weighted images with one final saturation.
