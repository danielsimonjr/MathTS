# intlut

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
intlut(image: NDImage, lut: readonly number[]): NDImage
```

**See Also:** [`imabsdiff`](../i-1/imabsdiff.md) · [`imadd`](../i-1/imadd.md) · [`imapplymatrix`](../i-3/imapplymatrix.md) · [`imcomplement`](../i-3/imcomplement.md) · [`imdivide`](../i-3/imdivide.md) · [`imlincomb`](../i-4/imlincomb.md) · [`immultiply`](../i-4/immultiply.md) · [`imsubtract`](imsubtract.md)
<!-- END GENERATED -->

Remaps integer pixel intensities through a 1-D lookup table (MATLAB `intlut`).

## Details

- `intlut(image, lut)` reads pixel `v`, rounds to `round(v)`, clamps to `[0, lut.length - 1]`, and outputs `lut[index]`.
- The LUT may be any positive length (256 for `uint8`, 65536 for `uint16`) and need not be monotonic.
- A `NaN` pixel maps to `NaN`; negative and oversized values clamp to the first and last LUT entries.
- The output keeps the input's shape and is a fresh array; a non-array or empty LUT throws.

## Examples

### Basic Examples

```ts
intlut([[0, 10, 254, 300]], [0, 50, 100]); // => [[0,100,100,100]]
```

### Properties & Relations

Rounding happens before clamping, so `1.4` rounds to index `1` and `1.6` to index `2`.

```ts
intlut([[1.4, 1.6]], [10, 20, 30]); // => [[20,30]]
```

## See Also

[`makelut`](../m/makelut.md) builds the tables this function applies, and [`applylut`](../a/applylut.md) runs a LUT over a neighborhood instead of a pixel.
