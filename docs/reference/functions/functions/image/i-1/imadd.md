# imadd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
imadd(a: number, b: number, options?: ImageArithmeticOptions): number
imadd(a: NDImage, b: NDImage | number, options?: ImageArithmeticOptions): NDImage
imadd(a: number, b: NDImage, options?: ImageArithmeticOptions): NDImage
imadd(a: number | NDImage, b: number | NDImage, options: ImageArithmeticOptions = {}): number | NDImage
```

**See Also:** [`imabsdiff`](imabsdiff.md) · [`imapplymatrix`](../i-3/imapplymatrix.md) · [`imcomplement`](../i-3/imcomplement.md) · [`imdivide`](../i-3/imdivide.md) · [`imlincomb`](../i-4/imlincomb.md) · [`immultiply`](../i-4/immultiply.md) · [`imsubtract`](../i-5/imsubtract.md) · [`intlut`](../i-5/intlut.md)
<!-- END GENERATED -->

Adds two images (or an image and a scalar) elementwise (MATLAB `imadd`).

## Details

- `imadd(a, b, options?)` accepts scalars or same-shape N-D arrays in any combination; two scalars return a scalar.
- The default output dtype is `'float64'`, which does no clipping. With an integer `options.dtype` such as `'uint8'` the result rounds half away from zero and saturates to the dtype range.
- Mismatched array shapes throw.

## Examples

### Basic Examples

```ts
imadd(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [10, 20],
    [30, 40],
  ]
); // => [[11,22],[33,44]]
```

### Options

With `dtype: 'uint8'` sums saturate at `255`.

```ts
imadd([[250, 250]], [[10, 10]], { dtype: 'uint8' }); // => [[255,255]]
```

## See Also

[`imsubtract`](../i-5/imsubtract.md), [`immultiply`](../i-4/immultiply.md), [`imdivide`](../i-3/imdivide.md), and the multi-term [`imlincomb`](../i-4/imlincomb.md) run the same saturation rules.
