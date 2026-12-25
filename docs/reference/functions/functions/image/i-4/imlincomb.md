# imlincomb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
imlincomb(terms: readonly LinearCombTerm[], offset: number = 0, options: ImageArithmeticOptions = {}): NDImage
```

**See Also:** [`imabsdiff`](../i-1/imabsdiff.md) · [`imadd`](../i-1/imadd.md) · [`imapplymatrix`](../i-3/imapplymatrix.md) · [`imcomplement`](../i-3/imcomplement.md) · [`imdivide`](../i-3/imdivide.md) · [`immultiply`](immultiply.md) · [`imsubtract`](../i-5/imsubtract.md) · [`intlut`](../i-5/intlut.md)
<!-- END GENERATED -->

Linear combination of images with one final rounding and saturation (MATLAB `imlincomb`).

## Details

- `imlincomb(terms, offset?, options?)` accumulates `sum(weight * image) + offset` in double precision across all terms and applies `options.dtype` rounding and saturation once at the end.
- `terms` is a non-empty array of `{ weight, image }` objects with identical shapes; a mismatch throws and so does an empty array.
- A single intermediate saturation, as opposed to chaining [`imadd`](../i-1/imadd.md) calls, avoids rounding error stacking.
- A scalar weight and image shape of any rank are allowed; the offset must be finite.

## Examples

### Basic Examples

```ts
imlincomb([
  {
    weight: 0.5,
    image: [
      [2, 4],
      [6, 8],
    ],
  },
  {
    weight: 0.25,
    image: [
      [4, 4],
      [4, 4],
    ],
  },
]); // => [[2,3],[4,5]]
```

### Options

The offset is added before the single saturation step.

```ts
imlincomb(
  [
    {
      weight: 1,
      image: [
        [1, 2],
        [3, 4],
      ],
    },
  ],
  10
); // => [[11,12],[13,14]]
```

An integer dtype saturates once after the whole sum.

```ts
imlincomb(
  [
    {
      weight: 100,
      image: [
        [1, 2],
        [3, 4],
      ],
    },
  ],
  0,
  { dtype: 'uint8' }
); // => [[100,200],[255,255]]
```

## See Also

The two-operand pair [`imadd`](../i-1/imadd.md) and [`immultiply`](../i-4/immultiply.md) saturate at each step; [`imapplymatrix`](../i-3/imapplymatrix.md) is the channel-mixing variant.
