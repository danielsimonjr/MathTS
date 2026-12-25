# imcomplement

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
imcomplement(image: number, options?: ImageArithmeticOptions): number
imcomplement(image: NDImage, options?: ImageArithmeticOptions): NDImage
imcomplement(image: number | NDImage, options: ImageArithmeticOptions = {}): number | NDImage
```

**See Also:** [`imabsdiff`](../i-1/imabsdiff.md) · [`imadd`](../i-1/imadd.md) · [`imapplymatrix`](imapplymatrix.md) · [`imdivide`](imdivide.md) · [`imlincomb`](../i-4/imlincomb.md) · [`immultiply`](../i-4/immultiply.md) · [`imsubtract`](../i-5/imsubtract.md) · [`intlut`](../i-5/intlut.md)
<!-- END GENERATED -->

Intensity complement of an image (MATLAB `imcomplement`).

## Details

- `imcomplement(image, options?)` computes `1 - x` for floating-point input (the default dtype `'float64'`), `255 - x` for `'uint8'`, `65535 - x` for `'uint16'`, and the dtype max minus `x` generally.
- Signed integer dtypes (`'int8'`, `'int16'`, `'int32'`) instead compute `-x - 1` before saturating, matching the two's-complement negation MATLAB uses.
- Scalars are complemented directly; arrays of any shape work elementwise.

## Examples

### Basic Examples

```ts
imcomplement([
  [0.2, 0.7],
  [1, 0],
]); // => [[0.8,0.30000000000000004],[0,1]]
```

### Options

```ts
imcomplement([[0, 255]], { dtype: 'uint8' }); // => [[255,0]]
```

## See Also

[`imlincomb`](../i-4/imlincomb.md) can express the same operation as a weighted combination with offset, and the tone tools under [`imageAdjust`](../i-1/imageAdjust.md) move ranges instead of flipping them.
